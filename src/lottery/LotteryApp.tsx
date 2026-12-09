import {
  Camera,
  Check,
  Copy,
  Dices,
  ExternalLink,
  QrCode,
  Sliders,
  Sparkles,
  Ticket,
  Trophy,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react'
import QRCode from 'qrcode'
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { synthEngine } from '../audio/synthEngine'
import { ConfettiCanvasController } from '../lib/confetti'
import { type CameraPreset, isHostMessage, postToHost } from '../protocol/remoteProtocol'
import { getGuestProfile } from '../services/guestIdentity'
import {
  drawLotteryWinner,
  getLocalTicket,
  getLotterySyncMode,
  joinLotteryRound,
  loadLotteryState,
  resetLotteryPhaseToIdle,
  seedDemoParticipants,
  startLotterySpin,
  subscribeLotteryState,
} from '../services/lotteryService'
import type { LotteryEntry, LotteryRoundState } from '../types/event'
import { MobileJoinView } from './components/MobileJoinView'

const LotteryCanvas3D = lazy(() => import('./scene/LotteryCanvas3D'))

const CAMERA_CYCLE: CameraPreset[] = ['wide', 'close', 'aerial']
const CAMERA_LABEL: Record<CameraPreset, string> = {
  wide: '全景機台',
  close: '球槽特寫',
  aerial: '高空俯瞰',
}

export function LotteryApp() {
  const urlParams = useMemo(() => new URLSearchParams(window.location.search), [])
  const isMobileJoinMode = urlParams.get('mode') === 'join'
  const isEmbedded = urlParams.get('embedded') === '1'

  if (isMobileJoinMode) {
    return <MobileJoinView />
  }

  return <LotteryBigScreen embedded={isEmbedded} />
}

function LotteryBigScreen({ embedded }: { embedded: boolean }) {
  const [state, setState] = useState<LotteryRoundState | null>(null)
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('wide')
  const [muted, setMuted] = useState(false)
  const [volume, setVolume] = useState(0.7)
  const [qrOpen, setQrOpen] = useState(true)
  const [qrDataUrl, setQrDataUrl] = useState<string>('')
  const [copiedLink, setCopiedLink] = useState(false)
  const [joinToast, setJoinToast] = useState<string | null>(null)
  const [quickJoinBusy, setQuickJoinBusy] = useState(false)
  const [demoBusy, setDemoBusy] = useState(false)
  const [myTicket, setMyTicket] = useState<LotteryEntry | null>(null)

  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const confettiRef = useRef<ConfettiCanvasController | null>(null)
  const prevEntryCountRef = useRef<number>(0)
  const prevWinnerIdRef = useRef<string | null>(null)
  const toastTimerRef = useRef<number | null>(null)

  const syncMode = getLotterySyncMode()
  const guestProfile = useMemo(() => getGuestProfile(), [])

  // Build absolute shareable mobile join & admin URLs (immune to missing trailing slashes)
  const baseHref = useMemo(() => {
    const base = import.meta.env.BASE_URL || '/'
    return base.endsWith('/') ? base : `${base}/`
  }, [])

  const joinUrl = useMemo(
    () => new URL(`${baseHref}lottery/?mode=join`, window.location.origin).toString(),
    [baseHref],
  )

  const adminUrl = useMemo(
    () => new URL(`${baseHref}admin/`, window.location.origin).toString(),
    [baseHref],
  )

  const showToast = useCallback((message: string) => {
    setJoinToast(message)
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current)
    }
    toastTimerRef.current = window.setTimeout(() => setJoinToast(null), 3200)
  }, [])

  const fireConfetti = useCallback(() => {
    confettiRef.current?.burst(145)
    synthEngine.playConfettiPop()
  }, [])

  // Generate offline crisp QR code
  useEffect(() => {
    let active = true
    void QRCode.toDataURL(joinUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: '#081224',
        light: '#FAF8F2',
      },
    }).then((dataUrl) => {
      if (active) setQrDataUrl(dataUrl)
    })
    return () => {
      active = false
    }
  }, [joinUrl])

  // Initialize 2D Canvas confetti controller
  useEffect(() => {
    if (!confettiCanvasRef.current) return
    const controller = new ConfettiCanvasController(confettiCanvasRef.current)
    confettiRef.current = controller
    const onResize = () => controller.resize()
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      controller.destroy()
      confettiRef.current = null
    }
  }, [])

  // Sync audio volume & mute
  useEffect(() => {
    synthEngine.setVolume(volume)
    synthEngine.setMuted(muted)
  }, [volume, muted])

  // Load initial lottery state and subscribe to real-time updates
  useEffect(() => {
    let active = true

    const handleIncomingState = (next: LotteryRoundState, isInitial: boolean) => {
      if (!active) return
      setState(next)

      // Check local guest ticket status
      const localTicket = getLocalTicket(next.roundId)
      const matched =
        (localTicket && next.entries.find((e) => e.id === localTicket.id)) ||
        (guestProfile && next.entries.find((e) => e.guestId === guestProfile.id)) ||
        null
      setMyTicket(matched)

      if (!isInitial && next.entries.length > prevEntryCountRef.current) {
        const newest = next.entries[next.entries.length - 1]
        if (newest) {
          synthEngine.playBallPop()
          showToast(
            `${newest.avatar} ${newest.nickname} 加入球池 → #${String(newest.ballNumber).padStart(2, '0')} 號彩球`,
          )
        }
      }
      prevEntryCountRef.current = next.entries.length

      if (!isInitial && next.phase === 'revealing' && next.activeWinnerId && next.activeWinnerId !== prevWinnerIdRef.current) {
        synthEngine.playJackpotFanfare()
        confettiRef.current?.burst(165)
      }
      prevWinnerIdRef.current = next.activeWinnerId
    }

    void loadLotteryState()
      .then((initial) => handleIncomingState(initial, true))
      .catch((err: unknown) => {
        showToast(err instanceof Error ? err.message : '無法讀取抽獎資料')
      })

    const unsub = subscribeLotteryState(
      (next) => handleIncomingState(next, false),
      () => fireConfetti(),
    )

    return () => {
      active = false
      unsub()
    }
  }, [guestProfile, showToast, fireConfetti])

  // Spin sound effect loop while machine is mixing
  useEffect(() => {
    if (state?.phase !== 'spinning') return
    let step = 0
    const timer = window.setInterval(() => {
      step += 1
      synthEngine.playSpinTick(Math.min(1, step / 20))
    }, 105)
    return () => window.clearInterval(timer)
  }, [state?.phase])

  // TV Lounge postMessage protocol handshake
  useEffect(() => {
    postToHost({
      source: 'encore-stage-client',
      type: 'encore:ready',
      capabilities: ['audio', 'camera', 'confetti'],
    })

    const onMessage = (event: MessageEvent) => {
      if (!isHostMessage(event.data)) return
      switch (event.data.type) {
        case 'encore:set-volume':
          setVolume(event.data.volume)
          break
        case 'encore:set-muted':
          setMuted(event.data.muted)
          break
        case 'encore:set-camera':
          setCameraPreset(event.data.preset)
          break
        case 'encore:cycle-camera':
          setCameraPreset((curr) => CAMERA_CYCLE[(CAMERA_CYCLE.indexOf(curr) + 1) % CAMERA_CYCLE.length])
          break
        case 'encore:trigger-confetti':
          fireConfetti()
          break
      }
    }

    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [fireConfetti])

  const activeWinner = useMemo(() => {
    if (!state || !state.activeWinnerId) return null
    return state.winners.find((w) => w.id === state.activeWinnerId) ?? null
  }, [state])

  const activePrize = useMemo(() => {
    if (!state) return null
    return state.prizes.find((p) => p.id === state.activePrizeId) ?? state.prizes[0] ?? null
  }, [state])

  const activePoolCount = useMemo(
    () => state?.entries.filter((e) => e.status === 'active').length ?? 0,
    [state],
  )

  const recentEntries = useMemo(
    () => (state ? [...state.entries].slice(-5).reverse() : []),
    [state],
  )

  const handleCopyJoinLink = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl)
      setCopiedLink(true)
      window.setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      showToast('請直接複製上方網址列或掃描 QR Code')
    }
  }

  const handleQuickGuestJoin = async () => {
    if (!guestProfile || quickJoinBusy) return
    setQuickJoinBusy(true)
    try {
      const result = await joinLotteryRound(guestProfile)
      setMyTicket(result.entry)
      showToast(
        result.alreadyJoined
          ? `你已領取過 #${String(result.entry.ballNumber).padStart(2, '0')} 號彩球！`
          : `🎉 成功加入！你的專屬彩球是 #${String(result.entry.ballNumber).padStart(2, '0')} 號`,
      )
      const latest = await loadLotteryState()
      setState(latest)
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : '加入失敗')
    } finally {
      setQuickJoinBusy(false)
    }
  }

  // Convenience local preview actions (only shown when Supabase is not configured)
  const handleLocalSeed = async () => {
    if (demoBusy) return
    setDemoBusy(true)
    try {
      const next = await seedDemoParticipants(12)
      setState(next)
      showToast('已加入 12 位模擬朋友進 3D 彩球機！')
    } finally {
      setDemoBusy(false)
    }
  }

  const handleLocalQuickDraw = async () => {
    if (!state || !activePrize || demoBusy) return
    if (activePoolCount === 0) {
      showToast('球池目前沒有彩球，先按「模擬 12 位朋友」或掃碼加入吧！')
      return
    }
    setDemoBusy(true)
    try {
      if (state.phase === 'revealing') {
        const idle = await resetLotteryPhaseToIdle()
        setState(idle)
        setDemoBusy(false)
        return
      }
      const spinning = await startLotterySpin(activePrize.id)
      setState(spinning)
      window.setTimeout(() => {
        void drawLotteryWinner(activePrize.id)
          .then(({ state: nextState }) => {
            setState(nextState)
          })
          .catch((err: unknown) => {
            showToast(err instanceof Error ? err.message : '抽獎失敗')
          })
          .finally(() => {
            setDemoBusy(false)
          })
      }, 3200)
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : '啟動抽獎失敗')
      setDemoBusy(false)
    }
  }

  return (
    <div className="lottery-root">
      {/* 3D Transparent Lotto Machine Canvas */}
      <div className="lottery-canvas-wrap">
        <Suspense fallback={null}>
          <LotteryCanvas3D
            entries={state?.entries ?? []}
            phase={state?.phase ?? 'idle'}
            activeWinner={activeWinner}
            cameraPreset={cameraPreset}
          />
        </Suspense>
      </div>

      {/* 2D Celebration Confetti Overlay */}
      <canvas ref={confettiCanvasRef} className="lottery-confetti-canvas" aria-hidden="true" />

      {/* Top Header (shown when standalone, compact when embedded inside TV) */}
      <header className={`lottery-hud-top ${embedded ? 'is-embedded' : ''}`}>
        <div className="lottery-brand-panel">
          <div className="lottery-live-pill">
            <span className={`live-dot ${state?.phase === 'spinning' ? 'is-spinning' : ''}`} />
            {state?.phase === 'spinning'
              ? '高壓氣流攪動開獎中…'
              : state?.phase === 'revealing'
                ? '恭喜幸運得主出爐！'
                : state?.registrationOpen
                  ? 'LIVE 開放掃碼加入'
                  : '報名已鎖定 · 準備開獎'}
          </div>
          <h1>{state?.title ?? '樂透彩球大抽獎'}</h1>
          <div className="lottery-sub-stats">
            <span>
              <Users size={13} /> 球池剩餘 <strong>{activePoolCount}</strong> 顆球（共{' '}
              {state?.entries.length ?? 0} 人）
            </span>
            <span className="sync-tag">
              {syncMode === 'supabase' ? '☁️ Supabase 雲端連線' : '🧪 本機預演模式'}
            </span>
          </div>
        </div>

        {!embedded && (
          <div className="lottery-top-links">
            <a href="../" className="lottery-pill-btn">
              回到電視大廳
            </a>
            <a href={adminUrl} target="_blank" rel="noreferrer" className="lottery-pill-btn is-gold">
              <Sliders size={15} />
              主持人後台
            </a>
          </div>
        )}
      </header>

      {/* Live Join Toast */}
      {joinToast && <div className="lottery-toast">{joinToast}</div>}

      {/* Left Broadcast Prize Board */}
      {state && (
        <aside className="lottery-prizes-panel" aria-label="本場抽獎獎項">
          <div className="panel-heading">
            <Trophy size={15} />
            <span>本場獎項清單（{state.prizes.length} 項）</span>
          </div>
          <div className="prize-card-list">
            {state.prizes.map((prize) => {
              const prizeWinners = state.winners.filter((w) => w.prizeId === prize.id && !w.voided)
              const isSelected = state.activePrizeId === prize.id
              const isDone = prizeWinners.length >= prize.quantity
              return (
                <div
                  key={prize.id}
                  className={`prize-board-card ${isSelected ? 'is-active' : ''} ${isDone ? 'is-done' : ''}`}
                  style={{ '--prize-accent': prize.accentColor } as React.CSSProperties}
                >
                  <div className="prize-board-head">
                    <span className="prize-rank-badge">{prize.rankLabel}</span>
                    <span className="prize-quota">
                      {prizeWinners.length} / {prize.quantity} 名
                    </span>
                  </div>
                  <div className="prize-board-title">{prize.title}</div>
                  <div className="prize-board-sub">{prize.subtitle}</div>
                  {prizeWinners.length > 0 && (
                    <div className="prize-winners-chips">
                      {prizeWinners.map((w) => (
                        <span key={w.id} className="winner-mini-chip">
                          {w.avatar} #{String(w.ballNumber).padStart(2, '0')} {w.nickname}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </aside>
      )}

      {/* Right Collapsible Mobile QR Join Panel */}
      {qrOpen && (
        <aside className="lottery-qr-panel" aria-label="手機掃碼加入抽獎">
          <div className="panel-heading">
            <QrCode size={15} />
            <span>手機掃碼加入球池</span>
          </div>

          <div className="qr-frame">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt="掃描 QR Code 加入樂透抽獎" className="qr-image" />
            ) : (
              <div className="qr-placeholder">產生中…</div>
            )}
          </div>

          <p className="qr-caption">
            輸入暱稱領取專屬彩球號碼
            <br />
            <span>每支手機限領一顆（防重複加入）</span>
          </p>

          <div className="qr-actions">
            <button type="button" className="qr-small-btn" onClick={handleCopyJoinLink}>
              {copiedLink ? <Check size={13} /> : <Copy size={13} />}
              {copiedLink ? '已複製連結' : '複製加入網址'}
            </button>
            <a href={joinUrl} target="_blank" rel="noreferrer" className="qr-small-btn">
              <ExternalLink size={13} />
              手機頁預覽
            </a>
          </div>

          {/* One-click guest join if viewer already checked in on TV Lounge */}
          {guestProfile && !myTicket && state?.registrationOpen && (
            <button
              type="button"
              className="guest-quick-join-btn"
              onClick={handleQuickGuestJoin}
              disabled={quickJoinBusy}
            >
              <Ticket size={15} />
              {quickJoinBusy ? '加入中…' : `用「${guestProfile.avatar} ${guestProfile.nickname}」直接領球`}
            </button>
          )}

          {myTicket && (
            <div className="my-ball-inline-badge">
              <span>
                我的彩球：<strong>#{String(myTicket.ballNumber).padStart(2, '0')}</strong>（
                {myTicket.avatar} {myTicket.nickname}）
              </span>
            </div>
          )}

          {recentEntries.length > 0 && (
            <div className="recent-joiners">
              <div className="recent-title">最新入池彩球</div>
              <div className="recent-list">
                {recentEntries.map((entry) => (
                  <div key={entry.id} className="recent-item">
                    <span className="recent-ball-dot" style={{ backgroundColor: entry.color }}>
                      {String(entry.ballNumber).padStart(2, '0')}
                    </span>
                    <span className="recent-name">
                      {entry.avatar} {entry.nickname}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      )}

      {/* Dramatic Winner Reveal Banner */}
      {state?.phase === 'revealing' && activeWinner && (
        <section className="winner-reveal-banner" aria-live="assertive">
          <div className="winner-reveal-prize">
            <Trophy size={18} />
            <span>
              {activeWinner.prizeRankLabel} · {activeWinner.prizeTitle}
            </span>
          </div>
          <div className="winner-reveal-hero">
            <div
              className="winner-ball-badge"
              style={{ backgroundColor: activeWinner.color }}
            >
              #{String(activeWinner.ballNumber).padStart(2, '0')}
            </div>
            <div className="winner-name-block">
              <span className="winner-congrats">CONGRATULATIONS!</span>
              <strong>
                {activeWinner.avatar} {activeWinner.nickname}
              </strong>
            </div>
          </div>
        </section>
      )}

      {/* Bottom Interactive Toolbar */}
      <div className="lottery-controls-bar" role="toolbar" aria-label="抽獎舞台控制列">
        {syncMode === 'local' && (
          <>
            <button
              type="button"
              className="lottery-pill-btn is-accent"
              onClick={handleLocalSeed}
              disabled={demoBusy}
              title="本機預演：一鍵加入 12 位模擬朋友進 3D 球池"
            >
              <UserPlus size={15} />
              模擬 12 位朋友
            </button>
            <button
              type="button"
              className="lottery-pill-btn is-gold"
              onClick={handleLocalQuickDraw}
              disabled={demoBusy}
              title="本機預演：立即搖球開獎"
            >
              <Dices size={15} />
              {state?.phase === 'revealing' ? '收起得主・下一抽' : demoBusy ? '搖球中…' : '本機試抽一球'}
            </button>
          </>
        )}

        <button
          type="button"
          className="lottery-pill-btn"
          onClick={() => {
            synthEngine.playClick()
            setCameraPreset((curr) => CAMERA_CYCLE[(CAMERA_CYCLE.indexOf(curr) + 1) % CAMERA_CYCLE.length])
          }}
        >
          <Camera size={15} />
          鏡頭：{CAMERA_LABEL[cameraPreset]}
        </button>

        <button
          type="button"
          className={`lottery-pill-btn ${qrOpen ? 'is-active' : ''}`}
          onClick={() => {
            synthEngine.playClick()
            setQrOpen((v) => !v)
          }}
        >
          <QrCode size={15} />
          {qrOpen ? '隱藏 QR' : '顯示 QR'}
        </button>

        <button type="button" className="lottery-pill-btn" onClick={fireConfetti}>
          <Sparkles size={15} />
          彩帶
        </button>

        <button
          type="button"
          className="lottery-pill-btn"
          onClick={() => setMuted((m) => !m)}
          aria-label={muted ? '取消靜音' : '靜音'}
        >
          {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
        </button>

        <a
          href={adminUrl}
          target="_blank"
          rel="noreferrer"
          className="lottery-pill-btn"
          title="開啟主持人後台（可改獎品、鎖定報名、遠端搖球開獎）"
        >
          <Sliders size={15} />
          主持人後台
        </a>
      </div>
    </div>
  )
}
