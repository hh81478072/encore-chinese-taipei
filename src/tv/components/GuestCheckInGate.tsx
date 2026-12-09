import { Monitor, ShieldCheck, Sliders, Sparkles } from 'lucide-react'
import { useState } from 'react'
import {
  GUEST_AVATARS,
  GUEST_BALL_COLORS,
  normalizeNickname,
  saveGuestProfile,
  setDisplayModeActive,
} from '../../services/guestIdentity'
import { syncGuestProfile } from '../../services/lotteryService'
import type { GuestProfile } from '../../types/event'

interface GuestCheckInGateProps {
  existingProfile?: GuestProfile | null
  onComplete: (profile: GuestProfile) => void
  onSkipDisplayMode: () => void
  onClose?: () => void
}

export function GuestCheckInGate({
  existingProfile,
  onComplete,
  onSkipDisplayMode,
  onClose,
}: GuestCheckInGateProps) {
  const [nickname, setNickname] = useState(existingProfile?.nickname ?? '')
  const [avatar, setAvatar] = useState<string>(existingProfile?.avatar ?? GUEST_AVATARS[0])
  const [color, setColor] = useState<string>(existingProfile?.color ?? GUEST_BALL_COLORS[0])
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const clean = normalizeNickname(nickname)
    if (!clean) {
      setError('請先輸入你的活動暱稱（最多 18 字）')
      return
    }
    const profile = saveGuestProfile({
      nickname: clean,
      avatar,
      color,
      existingId: existingProfile?.id,
    })
    void syncGuestProfile(profile)
    onComplete(profile)
  }

  return (
    <main className="tv-intro guest-gate-backdrop" aria-label="全站活動訪客報到">
      <div className="tv-intro-cabinet guest-gate-cabinet">
        <section className="tv-intro-screen guest-gate-screen">
          <span className="tv-intro-kicker">ENCORE CHINESE TAIPEI · EVENT CHECK-IN</span>
          <h1 className="tv-intro-title" style={{ fontSize: 'clamp(24px, 4.2vw, 36px)' }}>
            {existingProfile ? '修改你的活動名牌' : '歡迎入場！先領取你的玩家名牌'}
          </h1>
          <p className="tv-intro-subtitle" style={{ marginBottom: 20 }}>
            輸入暱稱與專屬頭像，即可一鍵參與 <strong>CH 2031 樂透彩球大抽獎</strong> 及未來所有現場互動頻道，資料會自動記在你的手機裡不需重複填寫。
          </p>

          <form className="guest-gate-form" onSubmit={handleSubmit}>
            {error && <div className="guest-gate-error">{error}</div>}

            <div className="guest-gate-field">
              <label htmlFor="site-guest-nickname">活動暱稱</label>
              <input
                id="site-guest-nickname"
                type="text"
                maxLength={18}
                placeholder="例如：阿明、台北小王子"
                value={nickname}
                onChange={(e) => {
                  setNickname(e.target.value)
                  if (error) setError(null)
                }}
                autoComplete="nickname"
                required
              />
            </div>

            <div className="guest-gate-field">
              <span className="guest-gate-label">選擇代表頭像</span>
              <div className="guest-avatar-grid">
                {GUEST_AVATARS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`guest-avatar-btn ${avatar === item ? 'is-selected' : ''}`}
                    onClick={() => setAvatar(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="guest-gate-field">
              <span className="guest-gate-label">專屬彩球代表色</span>
              <div className="guest-color-row">
                {GUEST_BALL_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`選擇顏色 ${hex}`}
                    className={`guest-color-btn ${color === hex ? 'is-selected' : ''}`}
                    style={{ backgroundColor: hex }}
                    onClick={() => setColor(hex)}
                  />
                ))}
              </div>
            </div>

            <div className="guest-gate-actions">
              <button type="submit" className="tv-btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
                <Sparkles size={17} />
                {existingProfile ? '儲存名牌變更' : '完成報到・打開電視'}
              </button>

              {onClose ? (
                <button type="button" className="tv-btn-secondary" onClick={onClose}>
                  取消
                </button>
              ) : (
                <button
                  type="button"
                  className="tv-btn-secondary"
                  onClick={() => {
                    setDisplayModeActive(true)
                    onSkipDisplayMode()
                  }}
                >
                  <Monitor size={16} />
                  大螢幕播放模式（免報到）
                </button>
              )}
            </div>
          </form>
        </section>

        <div className="tv-intro-bezel-footer">
          <span className="tv-led-status">
            <ShieldCheck size={14} />
            LOCALSTORAGE 防呆身分 · 全站互動通用
          </span>
          <a href={`${import.meta.env.BASE_URL}admin/`} className="guest-admin-link">
            <Sliders size={13} />
            主持人後台
          </a>
        </div>
      </div>
    </main>
  )
}
