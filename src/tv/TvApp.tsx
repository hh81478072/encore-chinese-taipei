import { useCallback, useEffect, useRef, useState } from 'react'
import { synthEngine } from '../audio/synthEngine'
import { isStageMessage, postToStage } from '../protocol/remoteProtocol'
import { getChannels, resolveChannelEmbedUrl } from '../services/channelService'
import { getGuestProfile, isDisplayModeActive } from '../services/guestIdentity'
import type { GuestProfile } from '../types/event'
import { ChannelInfoDrawer } from './components/ChannelInfoDrawer'
import { ChannelWall } from './components/ChannelWall'
import { GuestCheckInGate } from './components/GuestCheckInGate'
import { PowerOffScreen } from './components/PowerOffScreen'
import { RemoteControl } from './components/RemoteControl'
import { SignalWantedChannel } from './components/SignalWantedChannel'
import { StaticNoiseCanvas } from './components/StaticNoiseCanvas'
import { TvIntro } from './components/TvIntro'
import { TvIntroTransition } from './components/TvIntroTransition'
import { useTvStore } from './store'

export function TvApp() {
  const {
    power,
    channels,
    currentIndex,
    volume,
    muted,
    remoteExpanded,
    wallOpen,
    infoOpen,
    staticBurstKey,
    osdVisible,
    setPower,
    setChannels,
    selectChannelIndex,
    selectChannelNumber,
    nextChannel,
    prevChannel,
    adjustVolume,
    toggleMuted,
    setRemoteExpanded,
    setWallOpen,
    setInfoOpen,
    setOsdVisible,
  } = useTvStore()

  const iframeRef = useRef<HTMLIFrameElement | null>(null)
  const digitTimerRef = useRef<number | null>(null)
  const notFoundTimerRef = useRef<number | null>(null)
  const [digitBuffer, setDigitBuffer] = useState('')
  const [notFoundChannel, setNotFoundChannel] = useState<string | null>(null)

  const currentChannel = channels[currentIndex] ?? channels[0]
  const isTransitioning = power === 'transition-quick' || power === 'transition-full'
  const isLiveMounted = power === 'on' || isTransitioning

  const [guestProfile, setGuestProfile] = useState<GuestProfile | null>(() => getGuestProfile())
  const [displayMode, setDisplayMode] = useState<boolean>(() => isDisplayModeActive())
  const [editProfileOpen, setEditProfileOpen] = useState(false)

  const needsCheckIn = !guestProfile && !displayMode

  // Hydrate channels via unified data service (static JSON now, Supabase later)
  useEffect(() => {
    let active = true
    void getChannels().then((list) => {
      if (active && list.length > 0) {
        setChannels(list)
      }
    })
    return () => {
      active = false
    }
  }, [setChannels])

  // Sync audio engine and embedded stage whenever volume or mute changes
  useEffect(() => {
    synthEngine.setVolume(volume)
    synthEngine.setMuted(muted)
    const effectiveMuted = muted || isTransitioning
    postToStage(iframeRef.current, {
      source: 'encore-tv-host',
      type: 'encore:set-volume',
      volume,
    })
    postToStage(iframeRef.current, {
      source: 'encore-tv-host',
      type: 'encore:set-muted',
      muted: effectiveMuted,
    })
  }, [volume, muted, isTransitioning])

  // Sync URL query param (?ch=2027) so every channel is directly shareable
  useEffect(() => {
    if (power !== 'on' || !currentChannel) return
    const url = new URL(window.location.href)
    url.searchParams.set('ch', String(currentChannel.number))
    window.history.replaceState(null, '', url.toString())
  }, [power, currentChannel])

  // Gently fade OSD opacity after tuning (keep bright while typing digits)
  useEffect(() => {
    if (!osdVisible || digitBuffer.length > 0) return
    const timer = window.setTimeout(() => setOsdVisible(false), 3200)
    return () => window.clearTimeout(timer)
  }, [osdVisible, digitBuffer, currentIndex, volume, muted, setOsdVisible])

  // Cleanup keypad timers on unmount
  useEffect(() => {
    return () => {
      if (digitTimerRef.current !== null) window.clearTimeout(digitTimerRef.current)
      if (notFoundTimerRef.current !== null) window.clearTimeout(notFoundTimerRef.current)
    }
  }, [])

  // Listen for readiness handshake from embedded 3D stages
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!isStageMessage(event.data)) return
      if (event.data.type === 'encore:ready') {
        postToStage(iframeRef.current, {
          source: 'encore-tv-host',
          type: 'encore:set-volume',
          volume,
        })
        postToStage(iframeRef.current, {
          source: 'encore-tv-host',
          type: 'encore:set-muted',
          muted: muted || isTransitioning,
        })
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [volume, muted, isTransitioning])

  const handleTurnOnQuick = useCallback(() => {
    setPower('transition-quick')
  }, [setPower])

  const handleTurnOnFull = useCallback(() => {
    setPower('transition-full')
  }, [setPower])

  const handleTransitionComplete = useCallback(() => {
    setPower('on')
    setOsdVisible(true)
  }, [setPower, setOsdVisible])

  const handleTune = useCallback((action: () => void) => {
    synthEngine.playClick()
    synthEngine.playChannelStatic()
    action()
  }, [])

  const commitDigits = useCallback(
    (rawDigits: string) => {
      if (digitTimerRef.current !== null) {
        window.clearTimeout(digitTimerRef.current)
        digitTimerRef.current = null
      }
      if (!rawDigits) return

      const targetNum = Number(rawDigits)
      setDigitBuffer('')
      const found = selectChannelNumber(targetNum)
      if (found) {
        synthEngine.playChannelStatic()
        setNotFoundChannel(null)
      } else {
        setNotFoundChannel(rawDigits)
        setOsdVisible(true)
        if (notFoundTimerRef.current !== null) {
          window.clearTimeout(notFoundTimerRef.current)
        }
        notFoundTimerRef.current = window.setTimeout(() => {
          setNotFoundChannel(null)
        }, 1800)
      }
    },
    [selectChannelNumber, setOsdVisible],
  )

  const handleDigitPress = useCallback(
    (digit: string) => {
      synthEngine.playClick()
      setNotFoundChannel(null)
      setOsdVisible(true)
      setDigitBuffer((prev) => {
        const next = (prev + digit).slice(0, 4)
        if (digitTimerRef.current !== null) {
          window.clearTimeout(digitTimerRef.current)
        }
        if (next.length >= 4) {
          digitTimerRef.current = window.setTimeout(() => commitDigits(next), 180)
        } else {
          digitTimerRef.current = window.setTimeout(() => commitDigits(next), 1650)
        }
        return next
      })
    },
    [commitDigits, setOsdVisible],
  )

  const handleDigitBackspace = useCallback(() => {
    synthEngine.playClick()
    if (digitTimerRef.current !== null) {
      window.clearTimeout(digitTimerRef.current)
      digitTimerRef.current = null
    }
    setNotFoundChannel(null)
    setDigitBuffer((prev) => {
      const next = prev.slice(0, -1)
      if (next.length > 0) {
        digitTimerRef.current = window.setTimeout(() => commitDigits(next), 1650)
      }
      return next
    })
  }, [commitDigits])

  const handleDigitSubmit = useCallback(() => {
    synthEngine.playClick()
    if (digitBuffer.length > 0) {
      commitDigits(digitBuffer)
    }
  }, [commitDigits, digitBuffer])

  // Global keyboard shortcuts (← → tune, 0-9 direct dial, G wall, I info, M mute, R remote, Esc close)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (needsCheckIn || editProfileOpen) return
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return

      if (power === 'intro' && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault()
        handleTurnOnQuick()
        return
      }
      if (power !== 'on') return

      if (/^[0-9]$/.test(event.key) && !wallOpen) {
        event.preventDefault()
        handleDigitPress(event.key)
        return
      }

      if (event.key === 'Backspace' && digitBuffer.length > 0) {
        event.preventDefault()
        handleDigitBackspace()
        return
      }

      if (event.key === 'Enter' && digitBuffer.length > 0) {
        event.preventDefault()
        handleDigitSubmit()
        return
      }

      switch (event.key) {
        case 'ArrowRight':
          event.preventDefault()
          handleTune(nextChannel)
          break
        case 'ArrowLeft':
          event.preventDefault()
          handleTune(prevChannel)
          break
        case '+':
        case '=':
          synthEngine.playClick()
          adjustVolume(0.1)
          break
        case '-':
          synthEngine.playClick()
          adjustVolume(-0.1)
          break
        case 'm':
        case 'M':
          synthEngine.playClick()
          toggleMuted()
          break
        case 'g':
        case 'G':
          synthEngine.playClick()
          setWallOpen(!wallOpen)
          break
        case 'i':
        case 'I':
          synthEngine.playClick()
          setInfoOpen(!infoOpen)
          break
        case 'r':
        case 'R':
          synthEngine.playClick()
          setRemoteExpanded(!remoteExpanded)
          break
        case 'Escape':
          if (digitBuffer.length > 0) setDigitBuffer('')
          else if (wallOpen) setWallOpen(false)
          else if (infoOpen) setInfoOpen(false)
          else if (remoteExpanded) setRemoteExpanded(false)
          break
        default:
          break
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    needsCheckIn,
    editProfileOpen,
    power,
    wallOpen,
    infoOpen,
    remoteExpanded,
    digitBuffer,
    handleTurnOnQuick,
    handleTune,
    handleDigitPress,
    handleDigitBackspace,
    handleDigitSubmit,
    nextChannel,
    prevChannel,
    adjustVolume,
    toggleMuted,
    setWallOpen,
    setInfoOpen,
    setRemoteExpanded,
  ])

  if (!currentChannel) return null

  const osdNumberLabel = notFoundChannel
    ? `NO CH ${notFoundChannel}`
    : digitBuffer
      ? `CH ${digitBuffer.padEnd(4, '-')}`
      : `CH ${currentChannel.number}`

  return (
    <div className="tv-shell">
      {(needsCheckIn || editProfileOpen) && (
        <GuestCheckInGate
          existingProfile={guestProfile}
          onComplete={(profile) => {
            setGuestProfile(profile)
            setDisplayMode(false)
            setEditProfileOpen(false)
            if (power === 'intro') {
              handleTurnOnQuick()
            }
          }}
          onSkipDisplayMode={() => {
            setDisplayMode(true)
            setEditProfileOpen(false)
          }}
          onClose={editProfileOpen ? () => setEditProfileOpen(false) : undefined}
        />
      )}

      {!needsCheckIn && power === 'intro' && (
        <TvIntro
          initialChannel={currentChannel}
          channelCount={channels.length}
          onTurnOnQuick={handleTurnOnQuick}
          onTurnOnFull={handleTurnOnFull}
          onOpenWall={() => {
            synthEngine.playClick()
            setPower('on')
            setWallOpen(true)
          }}
        />
      )}

      {!needsCheckIn && power === 'off' && <PowerOffScreen onRestart={handleTurnOnQuick} />}

      {/* Preload live channel behind the zooming transition overlay so there is zero blank flash */}
      {!needsCheckIn && isLiveMounted && (
        <div className="tv-viewport">
          {power === 'on' && (
            <div className="tv-top-bar">
              <div className="tv-top-left-group">
                <button
                  type="button"
                  className="tv-brand-chip"
                  onClick={() => {
                    synthEngine.playClick()
                    setWallOpen(true)
                  }}
                  title="打開頻道總覽 (G)"
                >
                  <span className="tv-brand-dot" />
                  ENCORE CHINESE TAIPEI
                </button>

                {guestProfile ? (
                  <button
                    type="button"
                    className="tv-guest-chip"
                    onClick={() => {
                      synthEngine.playClick()
                      setEditProfileOpen(true)
                    }}
                    title="點擊修改活動暱稱與代表色"
                  >
                    <span
                      className="tv-guest-color-dot"
                      style={{ backgroundColor: guestProfile.color }}
                    />
                    {guestProfile.avatar} {guestProfile.nickname}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="tv-guest-chip"
                    onClick={() => {
                      synthEngine.playClick()
                      setEditProfileOpen(true)
                    }}
                    title="目前為大螢幕模式，點擊可登記玩家名牌"
                  >
                    📺 大螢幕模式
                  </button>
                )}

                <a
                  href={`${import.meta.env.BASE_URL}admin/`}
                  target="_blank"
                  rel="noreferrer"
                  className="tv-guest-chip"
                  title="開啟主持人導播後台"
                >
                  🎛️ 後台
                </a>
              </div>

              <div className={`tv-osd ${osdVisible || digitBuffer || notFoundChannel ? '' : 'is-faded'}`}>
                <div className={`tv-osd-number ${notFoundChannel ? 'is-error' : ''}`}>
                  {osdNumberLabel}
                </div>
                <div className="tv-osd-title">
                  {notFoundChannel
                    ? '查無此頻道'
                    : digitBuffer
                      ? '按 OK 或等待自動跳台'
                      : currentChannel.title}
                </div>
                <div className="tv-osd-volume">
                  {muted ? 'MUTED' : `VOL ${Math.round(volume * 100)}%`}
                </div>
              </div>
            </div>
          )}

          {power === 'on' && staticBurstKey > 0 && (
            <StaticNoiseCanvas key={staticBurstKey} burstDurationMs={460} />
          )}

          {currentChannel.kind === 'signal-wanted' ? (
            <SignalWantedChannel />
          ) : (
            <iframe
              key={currentChannel.id}
              ref={iframeRef}
              src={resolveChannelEmbedUrl(currentChannel)}
              title={`CH ${currentChannel.number} ${currentChannel.title}`}
              className="tv-iframe"
              allow="autoplay; fullscreen; accelerometer; gyroscope"
              sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-presentation"
            />
          )}

          {power === 'on' && (
            <RemoteControl
              channel={currentChannel}
              expanded={remoteExpanded}
              muted={muted}
              volume={volume}
              digitBuffer={digitBuffer}
              notFoundChannel={notFoundChannel}
              onToggleExpand={() => {
                synthEngine.playClick()
                setRemoteExpanded(!remoteExpanded)
              }}
              onPrevChannel={() => handleTune(prevChannel)}
              onNextChannel={() => handleTune(nextChannel)}
              onVolumeUp={() => {
                synthEngine.playClick()
                adjustVolume(0.1)
              }}
              onVolumeDown={() => {
                synthEngine.playClick()
                adjustVolume(-0.1)
              }}
              onToggleMute={() => {
                synthEngine.playClick()
                toggleMuted()
              }}
              onOpenWall={() => {
                synthEngine.playClick()
                setWallOpen(true)
              }}
              onOpenInfo={() => {
                synthEngine.playClick()
                setInfoOpen(true)
              }}
              onPowerOff={() => {
                synthEngine.playClick()
                setPower('off')
              }}
              onStageCamera={() => {
                synthEngine.playClick()
                postToStage(iframeRef.current, {
                  source: 'encore-tv-host',
                  type: 'encore:cycle-camera',
                })
              }}
              onStageConfetti={() => {
                synthEngine.playConfettiPop()
                postToStage(iframeRef.current, {
                  source: 'encore-tv-host',
                  type: 'encore:trigger-confetti',
                })
              }}
              onDigitPress={handleDigitPress}
              onDigitBackspace={handleDigitBackspace}
              onDigitSubmit={handleDigitSubmit}
            />
          )}
        </div>
      )}

      {isTransitioning && (
        <TvIntroTransition
          mode={power === 'transition-full' ? 'full' : 'quick'}
          targetChannel={currentChannel}
          onComplete={handleTransitionComplete}
        />
      )}

      {wallOpen && (
        <ChannelWall
          channels={channels}
          currentNumber={currentChannel.number}
          onSelect={(idx) => handleTune(() => selectChannelIndex(idx))}
          onClose={() => setWallOpen(false)}
        />
      )}

      {infoOpen && <ChannelInfoDrawer channel={currentChannel} onClose={() => setInfoOpen(false)} />}
    </div>
  )
}
