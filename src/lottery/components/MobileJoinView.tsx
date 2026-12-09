import { CheckCircle2, ShieldCheck, Sparkles, Ticket, Trophy } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  GUEST_AVATARS,
  GUEST_BALL_COLORS,
  getGuestProfile,
  normalizeNickname,
  saveGuestProfile,
} from '../../services/guestIdentity'
import {
  getLocalTicket,
  getLotterySyncMode,
  joinLotteryRound,
  loadLotteryState,
  subscribeLotteryState,
  syncGuestProfile,
} from '../../services/lotteryService'
import type { GuestProfile, LotteryEntry, LotteryRoundState } from '../../types/event'

export function MobileJoinView() {
  const [roundState, setRoundState] = useState<LotteryRoundState | null>(null)
  const [profile, setProfile] = useState<GuestProfile | null>(() => getGuestProfile())
  const [nickname, setNickname] = useState(() => getGuestProfile()?.nickname ?? '')
  const [avatar, setAvatar] = useState<string>(() => getGuestProfile()?.avatar ?? GUEST_AVATARS[0])
  const [color, setColor] = useState<string>(() => getGuestProfile()?.color ?? GUEST_BALL_COLORS[0])
  const [myTicket, setMyTicket] = useState<LotteryEntry | null>(null)
  const [duplicateNotice, setDuplicateNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)

  const syncMode = getLotterySyncMode()

  // Hydrate live round state and restore existing localStorage ticket automatically
  useEffect(() => {
    let active = true

    const applyState = (state: LotteryRoundState) => {
      if (!active) return
      setRoundState(state)

      const savedProfile = getGuestProfile()
      const localTicket = getLocalTicket(state.roundId)
      const matched =
        (localTicket && state.entries.find((e) => e.id === localTicket.id)) ||
        (savedProfile && state.entries.find((e) => e.guestId === savedProfile.id)) ||
        null

      if (matched) {
        setMyTicket(matched)
      } else if (localTicket && state.entries.length === 0 && syncMode === 'local') {
        setMyTicket(localTicket)
      }
    }

    void loadLotteryState()
      .then((state) => {
        applyState(state)
        if (active) setLoading(false)
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : '無法連線至抽獎系統')
          setLoading(false)
        }
      })

    const unsub = subscribeLotteryState(applyState)
    return () => {
      active = false
      unsub()
    }
  }, [syncMode])

  const myWinRecord = useMemo(() => {
    if (!roundState || !myTicket) return null
    return roundState.winners.find((w) => w.entryId === myTicket.id && !w.voided) ?? null
  }, [roundState, myTicket])

  const handleJoin = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault()
      if (submitting) return

      const clean = normalizeNickname(nickname)
      if (!clean) {
        setError('請先輸入你的暱稱（最多 18 字）')
        return
      }

      setSubmitting(true)
      setError(null)
      setDuplicateNotice(null)

      try {
        const saved = saveGuestProfile({
          nickname: clean,
          avatar,
          color,
          existingId: profile?.id,
        })
        setProfile(saved)
        void syncGuestProfile(saved)

        const result = await joinLotteryRound(saved)
        setMyTicket(result.entry)

        if (result.alreadyJoined) {
          if (result.reason === 'nickname') {
            setDuplicateNotice(`球池裡已經有「${result.entry.nickname}」囉！系統已自動幫你領回專屬彩球 #${String(result.entry.ballNumber).padStart(2, '0')}。`)
          } else {
            setDuplicateNotice('這支手機已經加入本場抽獎囉！以下為你保留的專屬號碼彩球。')
          }
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : '加入抽獎時發生錯誤，請稍後再試')
      } finally {
        setSubmitting(false)
      }
    },
    [submitting, nickname, avatar, color, profile],
  )

  const activePoolCount = roundState
    ? roundState.entries.filter((e) => e.status === 'active').length
    : 0

  return (
    <main className="mobile-join-shell">
      <div className="mobile-join-card">
        <header className="mobile-join-header">
          <span className="mobile-join-kicker">ENCORE CHINESE TAIPEI · CH 2031</span>
          <h1>{roundState?.title ?? '樂透彩球大抽獎'}</h1>
          <p className="mobile-join-meta">
            <span>目前球池：{activePoolCount} 顆彩球</span>
            <span className="meta-dot">•</span>
            <span>{syncMode === 'supabase' ? '雲端即時同步中' : '本機預演模式'}</span>
          </p>
        </header>

        {loading && <div className="mobile-status-box">正在連線至抽獎球池…</div>}

        {!loading && myTicket && (
          <section className="mobile-ticket-section" aria-label="我的專屬樂透彩球">
            {myWinRecord ? (
              <div className="mobile-win-banner">
                <Trophy size={22} />
                <div>
                  <strong>恭喜中獎！{myWinRecord.prizeRankLabel}</strong>
                  <span>{myWinRecord.prizeTitle}</span>
                </div>
              </div>
            ) : (
              <div className="mobile-joined-badge">
                <CheckCircle2 size={16} />
                已成功進入 3D 樂透彩球機！
              </div>
            )}

            <div className="mobile-ball-stage">
              <div
                className="mobile-lotto-ball"
                style={{
                  background: `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.45) 0%, ${myTicket.color} 42%, #0c1220 100%)`,
                }}
              >
                <div className="mobile-lotto-medallion" style={{ borderColor: myTicket.color }}>
                  <span className="mobile-lotto-num">
                    {String(myTicket.ballNumber).padStart(2, '0')}
                  </span>
                  <span className="mobile-lotto-name">{myTicket.nickname}</span>
                </div>
              </div>
            </div>

            <div className="mobile-ticket-info">
              <div className="mobile-ticket-player">
                <span className="mobile-ticket-avatar">{myTicket.avatar}</span>
                <div>
                  <strong>{myTicket.nickname}</strong>
                  <span>專屬編號 #{String(myTicket.ballNumber).padStart(2, '0')} 號球</span>
                </div>
              </div>
              <div className="mobile-ticket-hint">
                <ShieldCheck size={15} />
                <span>
                  {duplicateNotice ??
                    '此號碼牌已鎖定於你的手機（localStorage 防呆），重新整理或重掃 QR Code 不會重複加入。請保留此畫面以便中獎核對！'}
                </span>
              </div>
            </div>

            {roundState && roundState.prizes.length > 0 && (
              <div className="mobile-prizes-preview">
                <div className="mobile-prizes-title">
                  <Sparkles size={14} /> 本場獎項一覽
                </div>
                {roundState.prizes.map((prize) => (
                  <div key={prize.id} className="mobile-prize-row">
                    <span className="mobile-prize-rank" style={{ backgroundColor: prize.accentColor }}>
                      {prize.rankLabel}
                    </span>
                    <span className="mobile-prize-name">{prize.title}</span>
                    <span className="mobile-prize-qty">{prize.quantity} 名</span>
                  </div>
                ))}
              </div>
            )}

            <div className="mobile-footer-links">
              <a href="../" className="mobile-link-btn">
                回到電視大廳看 3D 舞台
              </a>
            </div>
          </section>
        )}

        {!loading && !myTicket && (
          <form className="mobile-join-form" onSubmit={handleJoin}>
            {roundState && !roundState.registrationOpen && (
              <div className="mobile-alert is-warn">
                本場抽獎目前已暫停報名，請等候主持人開放！
              </div>
            )}

            {error && <div className="mobile-alert is-error">{error}</div>}

            <div className="form-field">
              <label htmlFor="guest-nickname-input">你的活動暱稱（中獎時會顯示在大螢幕）</label>
              <input
                id="guest-nickname-input"
                type="text"
                maxLength={18}
                placeholder="例如：阿明、珍奶不加冰"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                required
                autoComplete="nickname"
              />
            </div>

            <div className="form-field">
              <span className="field-label">選擇代表頭像</span>
              <div className="avatar-picker-grid">
                {GUEST_AVATARS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`avatar-chip ${avatar === item ? 'is-selected' : ''}`}
                    onClick={() => setAvatar(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-field">
              <span className="field-label">選擇你的樂透彩球顏色</span>
              <div className="color-picker-row">
                {GUEST_BALL_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`選擇顏色 ${hex}`}
                    className={`color-swatch ${color === hex ? 'is-selected' : ''}`}
                    style={{ backgroundColor: hex }}
                    onClick={() => setColor(hex)}
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="mobile-submit-btn"
              disabled={submitting || (roundState ? !roundState.registrationOpen : false)}
            >
              <Ticket size={18} />
              {submitting ? '正在配發專屬彩球…' : '領取我的樂透彩球！'}
            </button>

            <p className="mobile-form-footnote">
              <ShieldCheck size={14} /> 每支手機限領一顆彩球，填完暱稱後全站互動頻道皆通用。
            </p>
          </form>
        )}
      </div>
    </main>
  )
}
