import {
  Check,
  Copy,
  Dices,
  Download,
  ExternalLink,
  Layers,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Shield,
  Sparkles,
  Trash2,
  Trophy,
  Unlock,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { GUEST_BALL_COLORS, generateUuid } from '../services/guestIdentity'
import {
  DEFAULT_LOCAL_HOST_PIN,
  type HostAuthState,
  addManualParticipant,
  broadcastLotteryConfetti,
  drawLotteryWinner,
  getHostAuthState,
  getLotterySyncMode,
  loadLotteryState,
  removeLotteryEntry,
  resetLotteryPhaseToIdle,
  seedDemoParticipants,
  signInHostLocal,
  signInHostSupabase,
  signOutHost,
  startLotterySpin,
  startNewLotteryRound,
  subscribeLotteryState,
  updateLotterySettings,
  voidWinnerForRedraw,
} from '../services/lotteryService'
import type { LotteryPrize, LotteryRoundState } from '../types/event'

export function AdminApp() {
  const [auth, setAuth] = useState<HostAuthState>({
    authenticated: false,
    mode: getLotterySyncMode(),
  })
  const [authLoading, setAuthLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [localPin, setLocalPin] = useState(DEFAULT_LOCAL_HOST_PIN)
  const [authError, setAuthError] = useState<string | null>(null)
  const [loginBusy, setLoginBusy] = useState(false)

  const [state, setState] = useState<LotteryRoundState | null>(null)
  const [draftTitle, setDraftTitle] = useState('')
  const [draftPrizes, setDraftPrizes] = useState<LotteryPrize[]>([])
  const [prizesDirty, setPrizesDirty] = useState(false)
  const [manualName, setManualName] = useState('')
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [bannerMsg, setBannerMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const [copiedJoin, setCopiedJoin] = useState(false)

  const autoDrawTimerRef = useRef<number | null>(null)

  const showBanner = useCallback((kind: 'ok' | 'err', text: string) => {
    setBannerMsg({ kind, text })
    window.setTimeout(() => {
      setBannerMsg((prev) => (prev?.text === text ? null : prev))
    }, 4000)
  }, [])

  // Check host session on mount
  useEffect(() => {
    let active = true
    void getHostAuthState().then((res) => {
      if (!active) return
      setAuth(res)
      setAuthLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  // Hydrate & subscribe to live lottery state once authenticated
  useEffect(() => {
    if (!auth.authenticated) return
    let active = true

    const syncIncoming = (next: LotteryRoundState) => {
      if (!active) return
      setState(next)
      setDraftTitle((prev) => prev || next.title)
      setDraftPrizes((prev) => (prev.length === 0 ? next.prizes : prev))
    }

    void loadLotteryState()
      .then((initial) => {
        if (!active) return
        setState(initial)
        setDraftTitle(initial.title)
        setDraftPrizes(initial.prizes)
        setPrizesDirty(false)
      })
      .catch((err: unknown) => {
        showBanner('err', err instanceof Error ? err.message : '讀取抽獎狀態失敗')
      })

    const unsub = subscribeLotteryState(syncIncoming)
    return () => {
      active = false
      unsub()
      if (autoDrawTimerRef.current !== null) {
        window.clearTimeout(autoDrawTimerRef.current)
      }
    }
  }, [auth.authenticated, showBanner])

  const baseHref = useMemo(() => {
    const base = import.meta.env.BASE_URL || '/'
    return base.endsWith('/') ? base : `${base}/`
  }, [])

  const joinUrl = useMemo(
    () => new URL(`${baseHref}lottery/?mode=join`, window.location.origin).toString(),
    [baseHref],
  )
  const bigScreenUrl = useMemo(
    () => new URL(`${baseHref}?ch=2031&display=1`, window.location.origin).toString(),
    [baseHref],
  )
  const standaloneLotteryUrl = useMemo(
    () => new URL(`${baseHref}lottery/`, window.location.origin).toString(),
    [baseHref],
  )

  const activePoolCount = useMemo(
    () => state?.entries.filter((e) => e.status === 'active').length ?? 0,
    [state],
  )

  const activeWinner = useMemo(() => {
    if (!state || !state.activeWinnerId) return null
    return state.winners.find((w) => w.id === state.activeWinnerId) ?? null
  }, [state])

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault()
    if (loginBusy) return
    setLoginBusy(true)
    setAuthError(null)
    try {
      const result =
        auth.mode === 'supabase'
          ? await signInHostSupabase(email, password)
          : signInHostLocal(localPin)
      setAuth(result)
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : '登入失敗')
    } finally {
      setLoginBusy(false)
    }
  }

  const handleLogout = async () => {
    await signOutHost()
    setAuth({ authenticated: false, mode: getLotterySyncMode() })
  }

  const runAction = async (label: string, fn: () => Promise<LotteryRoundState | void>, okMsg?: string) => {
    setBusyAction(label)
    try {
      const updated = await fn()
      if (updated) setState(updated)
      if (okMsg) showBanner('ok', okMsg)
    } catch (err: unknown) {
      showBanner('err', err instanceof Error ? err.message : '操作失敗')
    } finally {
      setBusyAction(null)
    }
  }

  const handleOneClickDraw = async () => {
    if (!state) return
    if (activePoolCount === 0) {
      showBanner('err', '球池目前是空的！先請朋友掃碼加入或點「產生模擬觀眾」。')
      return
    }
    const targetPrizeId = state.activePrizeId || state.prizes[0]?.id
    if (!targetPrizeId) return

    setBusyAction('auto-draw')
    try {
      const spinning = await startLotterySpin(targetPrizeId)
      setState(spinning)
      showBanner('ok', '🌀 大螢幕開始高速搖球！3.2 秒後自動出球揭曉…')

      if (autoDrawTimerRef.current !== null) window.clearTimeout(autoDrawTimerRef.current)
      autoDrawTimerRef.current = window.setTimeout(() => {
        void drawLotteryWinner(targetPrizeId)
          .then(({ state: nextState, winner }) => {
            setState(nextState)
            showBanner(
              'ok',
              `🎉 抽出得主：#${String(winner.ballNumber).padStart(2, '0')} ${winner.avatar} ${winner.nickname}（${winner.prizeRankLabel}）`,
            )
          })
          .catch((err: unknown) => {
            showBanner('err', err instanceof Error ? err.message : '開獎失敗')
          })
          .finally(() => setBusyAction(null))
      }, 3200)
    } catch (err: unknown) {
      showBanner('err', err instanceof Error ? err.message : '啟動搖球失敗')
      setBusyAction(null)
    }
  }

  const handleUpdatePrizeField = (id: string, field: keyof LotteryPrize, value: string | number) => {
    setDraftPrizes((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)))
    setPrizesDirty(true)
  }

  const handleAddPrize = () => {
    const nextIdx = draftPrizes.length + 1
    setDraftPrizes((prev) => [
      ...prev,
      {
        id: `prize-${generateUuid().slice(0, 8)}`,
        rankLabel: `加碼獎 ${nextIdx}`,
        title: '主持人現場驚喜獎',
        subtitle: '臨時加碼歡樂獎項',
        quantity: 1,
        accentColor: GUEST_BALL_COLORS[nextIdx % GUEST_BALL_COLORS.length],
      },
    ])
    setPrizesDirty(true)
  }

  const handleRemovePrize = (id: string) => {
    if (draftPrizes.length <= 1) {
      showBanner('err', '至少需保留 1 個獎項')
      return
    }
    setDraftPrizes((prev) => prev.filter((p) => p.id !== id))
    setPrizesDirty(true)
  }

  const handleSaveSettings = async () => {
    const validPrizes = draftPrizes.map((p) => ({
      ...p,
      rankLabel: p.rankLabel.trim() || '獎項',
      title: p.title.trim() || '神秘好禮',
      subtitle: p.subtitle.trim(),
      quantity: Math.max(1, Number(p.quantity) || 1),
    }))
    const nextActiveId = validPrizes.some((p) => p.id === state?.activePrizeId)
      ? state?.activePrizeId
      : validPrizes[0].id

    await runAction(
      'save-settings',
      () =>
        updateLotterySettings({
          title: draftTitle.trim() || '安可之夜 · 樂透彩球大抽獎',
          prizes: validPrizes,
          activePrizeId: nextActiveId,
        }),
      '已儲存活動標題與獎品設定，大螢幕已同步更新！',
    )
    setPrizesDirty(false)
  }

  const handleManualAdd = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!manualName.trim()) return
    await runAction(
      'manual-add',
      async () => {
        const next = await addManualParticipant(manualName)
        setManualName('')
        return next
      },
      '已將參加者補登進 3D 樂透球池！',
    )
  }

  const handleExportCsv = () => {
    if (!state || state.winners.length === 0) {
      showBanner('err', '目前尚無中獎紀錄可匯出')
      return
    }
    const header = ['獎項等級', '獎項名稱', '彩球編號', '暱稱', '狀態', '抽獎時間']
    const rows = state.winners.map((w) => [
      w.prizeRankLabel,
      w.prizeTitle,
      String(w.ballNumber).padStart(2, '0'),
      w.nickname,
      w.voided ? '已作廢重抽' : '有效中獎',
      new Date(w.drawnAt).toLocaleString('zh-TW'),
    ])
    const csv = '\uFEFF' + [header, ...rows].map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `encore-lottery-winners-${state.roundId}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleCopyJoin = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl)
      setCopiedJoin(true)
      window.setTimeout(() => setCopiedJoin(false), 1800)
    } catch {
      showBanner('err', '無法自動複製，請手動複製連結')
    }
  }

  if (authLoading) {
    return (
      <main className="admin-login-shell">
        <div className="admin-login-card">正在載入主持人導播台…</div>
      </main>
    )
  }

  if (!auth.authenticated) {
    return (
      <main className="admin-login-shell">
        <div className="admin-login-card">
          <div className="admin-login-badge">
            <Shield size={16} />
            {auth.mode === 'supabase' ? 'SUPABASE HOST AUTH' : 'LOCAL PREVIEW DIRECTOR'}
          </div>
          <h1>主持人導播後台</h1>
          <p className="admin-login-desc">
            {auth.mode === 'supabase'
              ? '請使用在 Supabase Authentication 建立的主持人 Email 與密碼登入，登入後即可遠端操控大螢幕 3D 搖獎球機。'
              : `目前尚未設定 Supabase 金鑰，自動啟用「本機預演模式」。請輸入預演 PIN 碼（預設 ${DEFAULT_LOCAL_HOST_PIN}），可與同一瀏覽器的 3D 抽獎大螢幕分頁即時連動！`}
          </p>

          {authError && <div className="admin-alert is-err">{authError}</div>}

          <form onSubmit={handleLogin} className="admin-login-form">
            {auth.mode === 'supabase' ? (
              <>
                <label className="admin-field">
                  <span>主持人 Email</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="host@example.com"
                    autoComplete="username"
                  />
                </label>
                <label className="admin-field">
                  <span>密碼</span>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                  />
                </label>
              </>
            ) : (
              <label className="admin-field">
                <span>預演主持人 PIN 碼（預設 {DEFAULT_LOCAL_HOST_PIN}）</span>
                <input
                  type="password"
                  required
                  value={localPin}
                  onChange={(e) => setLocalPin(e.target.value)}
                  placeholder="輸入 2026"
                />
              </label>
            )}

            <button type="submit" className="admin-btn is-gold is-full" disabled={loginBusy}>
              <Unlock size={16} />
              {loginBusy ? '驗證中…' : '登入主持人控台'}
            </button>
          </form>

          <div className="admin-login-footer">
            <a href="../">← 回到電視大廳</a>
            <a href="../lottery/">直接看 3D 抽獎台 →</a>
          </div>
        </div>
      </main>
    )
  }

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-brand">
          <span className="admin-mode-pill">
            {auth.mode === 'supabase' ? '☁️ Supabase 雲端正式版' : '🧪 本機預演同步模式'}
          </span>
          <h1>Encore 活動主持人導播後台</h1>
        </div>
        <div className="admin-top-actions">
          <button type="button" className="admin-btn" onClick={handleCopyJoin}>
            {copiedJoin ? <Check size={15} /> : <Copy size={15} />}
            {copiedJoin ? '已複製加入連結' : '複製手機加入網址'}
          </button>
          <a href={bigScreenUrl} target="_blank" rel="noreferrer" className="admin-btn">
            <ExternalLink size={15} />
            開電視大螢幕
          </a>
          <a href={standaloneLotteryUrl} target="_blank" rel="noreferrer" className="admin-btn">
            <Dices size={15} />
            全螢幕 3D 球機
          </a>
          <button type="button" className="admin-btn is-danger" onClick={handleLogout}>
            <LogOut size={15} />
            登出
          </button>
        </div>
      </header>

      {bannerMsg && (
        <div className={`admin-toast ${bannerMsg.kind === 'err' ? 'is-err' : 'is-ok'}`}>
          {bannerMsg.text}
        </div>
      )}

      {state && (
        <main className="admin-grid">
          {/* 1. Live Draw Director Deck */}
          <section className="admin-card is-highlight">
            <div className="card-head">
              <h2>
                <Zap size={18} /> 遠端開獎導播台
              </h2>
              <span className={`phase-chip is-${state.phase}`}>
                {state.phase === 'idle'
                  ? '待機中'
                  : state.phase === 'spinning'
                    ? '🌀 高速搖球中'
                    : '🎉 揭曉得主中'}
              </span>
            </div>

            <div className="director-stats-row">
              <div className="stat-box">
                <span>球池可抽彩球</span>
                <strong>{activePoolCount}</strong>
              </div>
              <div className="stat-box">
                <span>總參加人數</span>
                <strong>{state.entries.length}</strong>
              </div>
              <div className="stat-box">
                <span>已抽出有效得主</span>
                <strong>{state.winners.filter((w) => !w.voided).length}</strong>
              </div>
            </div>

            <div className="director-target-section">
              <div className="sub-label">1. 選擇目前要抽的獎項：</div>
              <div className="target-prize-pills">
                {state.prizes.map((prize) => {
                  const wonCount = state.winners.filter((w) => w.prizeId === prize.id && !w.voided).length
                  const isSelected = state.activePrizeId === prize.id
                  return (
                    <button
                      key={prize.id}
                      type="button"
                      className={`target-prize-pill ${isSelected ? 'is-selected' : ''}`}
                      style={{ '--pill-color': prize.accentColor } as React.CSSProperties}
                      onClick={() =>
                        void runAction('select-prize', () =>
                          updateLotterySettings({ activePrizeId: prize.id }),
                        )
                      }
                    >
                      <span className="pill-rank">{prize.rankLabel}</span>
                      <strong>{prize.title}</strong>
                      <small>
                        {wonCount}/{prize.quantity}
                      </small>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="director-buttons">
              <button
                type="button"
                className="admin-btn is-gold is-lg"
                disabled={busyAction !== null || activePoolCount === 0}
                onClick={handleOneClickDraw}
              >
                <Zap size={18} />
                {busyAction === 'auto-draw' ? '搖球開獎中…' : '一鍵搖球並開獎（3.2 秒）'}
              </button>

              <button
                type="button"
                className="admin-btn is-cobalt"
                disabled={busyAction !== null || activePoolCount === 0}
                onClick={() =>
                  void runAction(
                    'spin',
                    () => startLotterySpin(state.activePrizeId),
                    '已啟動大螢幕 3D 搖球機！',
                  )
                }
              >
                <RefreshCw size={16} />
                手動開始搖球
              </button>

              <button
                type="button"
                className="admin-btn is-emerald"
                disabled={busyAction !== null || activePoolCount === 0}
                onClick={() =>
                  void runAction(
                    'draw',
                    async () => {
                      const res = await drawLotteryWinner(state.activePrizeId)
                      return res.state
                    },
                    '已抽出幸運彩球！',
                  )
                }
              >
                <Dices size={16} />
                手動立即出球
              </button>

              <button
                type="button"
                className="admin-btn"
                disabled={busyAction !== null}
                onClick={() =>
                  void runAction('confetti', async () => {
                    await broadcastLotteryConfetti()
                  }, '已送出全場安可彩帶指令！')
                }
              >
                <Sparkles size={16} />
                遠端噴彩帶
              </button>
            </div>

            {state.phase === 'revealing' && activeWinner && (
              <div className="active-winner-control">
                <div>
                  <strong>
                    剛抽出：{activeWinner.prizeRankLabel} — #{String(activeWinner.ballNumber).padStart(2, '0')}{' '}
                    {activeWinner.avatar} {activeWinner.nickname}
                  </strong>
                  <span>確認得主在場後可點「回待機」，若不在場可點「作廢重抽」。</span>
                </div>
                <div className="active-winner-btns">
                  <button
                    type="button"
                    className="admin-btn"
                    onClick={() =>
                      void runAction('idle', () => resetLotteryPhaseToIdle(), '已收起揭曉畫面，回到待機狀態')
                    }
                  >
                    確認得主・回待機
                  </button>
                  <button
                    type="button"
                    className="admin-btn is-danger"
                    onClick={() =>
                      void runAction(
                        'void',
                        () => voidWinnerForRedraw(activeWinner.id),
                        '已將該得主標記為作廢（不回球池），可立即重抽！',
                      )
                    }
                  >
                    <RotateCcw size={15} />
                    不在場作廢重抽
                  </button>
                </div>
              </div>
            )}

            <div className="round-controls-strip">
              <button
                type="button"
                className={`admin-btn ${state.registrationOpen ? 'is-emerald' : 'is-warn'}`}
                onClick={() =>
                  void runAction(
                    'toggle-reg',
                    () => updateLotterySettings({ registrationOpen: !state.registrationOpen }),
                    state.registrationOpen ? '已鎖定手機報名，停止新彩球入池' : '已重新開放手機掃碼報名',
                  )
                }
              >
                {state.registrationOpen ? <Lock size={15} /> : <Unlock size={15} />}
                {state.registrationOpen ? '報名開放中（點此鎖定）' : '報名已鎖定（點此開放）'}
              </button>

              <button
                type="button"
                className="admin-btn"
                onClick={() =>
                  void runAction(
                    'seed',
                    () => seedDemoParticipants(12),
                    '已加入 12 位模擬觀眾進球池方便預演！',
                  )
                }
              >
                <UserPlus size={15} />
                加入 12 位模擬朋友
              </button>

              <button
                type="button"
                className="admin-btn is-danger"
                onClick={() => {
                  if (
                    window.confirm(
                      '確定要「開啟全新一局」嗎？球池與本場中獎名單將清空，且所有朋友的手機都能重新掃碼參加新場次。',
                    )
                  ) {
                    void runAction(
                      'new-round',
                      () => startNewLotteryRound(draftTitle),
                      '已建立全新抽獎場次！所有手機可重新加入。',
                    )
                  }
                }}
              >
                <RotateCcw size={15} />
                開啟全新一局
              </button>
            </div>
          </section>

          {/* 2. Prize & Event Settings */}
          <section className="admin-card">
            <div className="card-head">
              <h2>
                <Trophy size={18} /> 活動標題與獎品設定（預設 3 項，可隨時編修）
              </h2>
              <button
                type="button"
                className="admin-btn is-gold"
                disabled={busyAction === 'save-settings'}
                onClick={handleSaveSettings}
              >
                <Save size={15} />
                {prizesDirty ? '儲存變更*' : '儲存設定'}
              </button>
            </div>

            <label className="admin-field" style={{ marginBottom: 14 }}>
              <span>抽獎大螢幕主標題</span>
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => {
                  setDraftTitle(e.target.value)
                  setPrizesDirty(true)
                }}
              />
            </label>

            <div className="prizes-editor-list">
              {draftPrizes.map((prize) => (
                <div key={prize.id} className="prize-editor-row">
                  <input
                    type="text"
                    className="input-rank"
                    value={prize.rankLabel}
                    onChange={(e) => handleUpdatePrizeField(prize.id, 'rankLabel', e.target.value)}
                    placeholder="獎項等級"
                  />
                  <input
                    type="text"
                    className="input-title"
                    value={prize.title}
                    onChange={(e) => handleUpdatePrizeField(prize.id, 'title', e.target.value)}
                    placeholder="獎品名稱"
                  />
                  <input
                    type="text"
                    className="input-sub"
                    value={prize.subtitle}
                    onChange={(e) => handleUpdatePrizeField(prize.id, 'subtitle', e.target.value)}
                    placeholder="簡短說明"
                  />
                  <input
                    type="number"
                    min={1}
                    max={99}
                    className="input-qty"
                    value={prize.quantity}
                    onChange={(e) => handleUpdatePrizeField(prize.id, 'quantity', Number(e.target.value))}
                    title="名額"
                  />
                  <button
                    type="button"
                    className="icon-del-btn"
                    onClick={() => handleRemovePrize(prize.id)}
                    title="刪除此獎項"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>

            <button type="button" className="admin-btn" style={{ marginTop: 10 }} onClick={handleAddPrize}>
              <Plus size={15} />
              新增一個加碼獎項
            </button>
          </section>

          {/* 3. Participant Pool Management */}
          <section className="admin-card">
            <div className="card-head">
              <h2>
                <Users size={18} /> 球池參加者名單（{state.entries.length} 人）
              </h2>
            </div>

            <form className="manual-add-form" onSubmit={handleManualAdd}>
              <input
                type="text"
                maxLength={18}
                placeholder="手動補登朋友暱稱（現場沒帶手機也OK）"
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
              />
              <button type="submit" className="admin-btn is-cobalt" disabled={!manualName.trim()}>
                <UserPlus size={15} />
                加入球池
              </button>
            </form>

            <div className="entries-table-wrap">
              {state.entries.length === 0 ? (
                <div className="empty-hint">目前球池尚無彩球，請讓朋友掃描大螢幕 QR Code 或點上方「加入 12 位模擬朋友」。</div>
              ) : (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>球號</th>
                      <th>暱稱</th>
                      <th>狀態</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...state.entries].reverse().map((entry) => (
                      <tr key={entry.id}>
                        <td>
                          <span className="table-ball-pill" style={{ backgroundColor: entry.color }}>
                            #{String(entry.ballNumber).padStart(2, '0')}
                          </span>
                        </td>
                        <td>
                          {entry.avatar} {entry.nickname}
                        </td>
                        <td>
                          <span className={`status-tag is-${entry.status}`}>
                            {entry.status === 'active'
                              ? '球池中'
                              : entry.status === 'won'
                                ? '已中獎'
                                : '已作廢'}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="icon-del-btn"
                            title="移除參加者"
                            onClick={() =>
                              void runAction(
                                `del-${entry.id}`,
                                () => removeLotteryEntry(entry.id),
                                `已移除 ${entry.nickname}`,
                              )
                            }
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>

          {/* 4. Winners Record & Extensible Modules */}
          <section className="admin-card">
            <div className="card-head">
              <h2>
                <Trophy size={18} /> 開獎紀錄（{state.winners.length} 筆）
              </h2>
              <button type="button" className="admin-btn" onClick={handleExportCsv}>
                <Download size={15} />
                匯出 CSV
              </button>
            </div>

            {state.winners.length === 0 ? (
              <div className="empty-hint">尚未開獎，按下上方「一鍵搖球並開獎」即可抽出第一位得主！</div>
            ) : (
              <div className="winners-log-list">
                {state.winners.map((w) => (
                  <div key={w.id} className={`winner-log-item ${w.voided ? 'is-voided' : ''}`}>
                    <span className="table-ball-pill" style={{ backgroundColor: w.color }}>
                      #{String(w.ballNumber).padStart(2, '0')}
                    </span>
                    <div className="winner-log-main">
                      <strong>
                        {w.avatar} {w.nickname}
                      </strong>
                      <span>
                        {w.prizeRankLabel} · {w.prizeTitle}
                        {w.voided ? '（已作廢重抽）' : ''}
                      </span>
                    </div>
                    {!w.voided && (
                      <button
                        type="button"
                        className="admin-btn is-sm"
                        onClick={() =>
                          void runAction('void', () => voidWinnerForRedraw(w.id), '已標記作廢')
                        }
                      >
                        作廢
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="future-modules-box">
              <div className="future-head">
                <Layers size={15} /> 全站互動模組擴充插槽（共用 `guests` 訪客名牌）
              </div>
              <p>
                所有訪客首次進站輸入的暱稱與頭像均統一存於 <code>guests</code> 資料表，未來可直接在這個後台掛載：
              </p>
              <div className="future-chips">
                <span>🗳️ 現場即時投票</span>
                <span>💬 3D 舞台即時彈幕</span>
                <span>⚡ 好友快問快答</span>
                <span>🎵 現場點歌應援</span>
              </div>
            </div>
          </section>
        </main>
      )}
    </div>
  )
}
