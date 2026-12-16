import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { isHostMessage, postToHost } from '../protocol/remoteProtocol'
import { chiptune } from './chiptune'
import { SuperWananEngine } from './engine'
import { VICTORY_DIALOGUE } from './level11'
import { getSpriteBank, spriteToDataUrl } from './sprites'
import { VIEW_HEIGHT, VIEW_WIDTH } from './types'
import type { GameHudSnapshot } from './types'

const INITIAL_HUD: GameHudSnapshot = {
  phase: 'title',
  score: 0,
  coins: 0,
  lives: 3,
  timeLeft: 400,
  playerForm: 'small',
  dialogueIndex: 0,
  dialogueFinished: false,
  flagBonus: 0,
  timeBonus: 0,
  checkpointReached: false,
  muted: false,
}

function detectMobileTouch(): boolean {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia('(pointer: coarse)').matches ||
    Math.min(window.innerWidth, window.innerHeight) <= 640
  )
}

export function GameApp() {
  const stageFrameRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const engineRef = useRef<SuperWananEngine | null>(null)
  const [hud, setHud] = useState<GameHudSnapshot>(INITIAL_HUD)
  const [muted, setMuted] = useState(false)
  const [isMobileTouch, setIsMobileTouch] = useState<boolean>(() => detectMobileTouch())
  const [desktopTouchPad, setDesktopTouchPad] = useState(false)

  // Generate crisp pixel portraits once for the Title Card & Victory RPG Dialogue Box
  const portraits = useMemo(() => {
    const bank = getSpriteBank()
    return {
      wanan: spriteToDataUrl(bank.portraits.wanan, 4),
      jensen: spriteToDataUrl(bank.portraits.jensen, 4),
      wananSprite: spriteToDataUrl(bank.wananSuper.idleR, 3),
      jensenSprite: spriteToDataUrl(bank.jensen.celebrateLeft, 3),
    }
  }, [])

  // Initialize game engine & dynamically adapt logical viewport width on phone rotation / resize
  useEffect(() => {
    const canvas = canvasRef.current
    const frame = stageFrameRef.current
    if (!canvas || !frame) return

    canvas.width = VIEW_WIDTH
    canvas.height = VIEW_HEIGHT

    const engine = new SuperWananEngine(canvas, (snapshot) => {
      setHud(snapshot)
    })
    engineRef.current = engine

    const syncViewportWidth = () => {
      const rect = frame.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      const aspect = rect.width / rect.height
      engine.setViewWidth(VIEW_HEIGHT * aspect)
    }

    syncViewportWidth()
    engine.startLoop()

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            syncViewportWidth()
          })
        : null
    observer?.observe(frame)

    const onOrientationOrResize = () => {
      setIsMobileTouch(detectMobileTouch())
      syncViewportWidth()
      window.setTimeout(syncViewportWidth, 180)
    }
    window.addEventListener('resize', onOrientationOrResize)
    window.addEventListener('orientationchange', onOrientationOrResize)

    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', onOrientationOrResize)
      window.removeEventListener('orientationchange', onOrientationOrResize)
      engine.destroy()
      engineRef.current = null
    }
  }, [])

  // Handshake with Encore TV host so remote volume/mute syncs cleanly
  useEffect(() => {
    postToHost({
      source: 'encore-stage-client',
      type: 'encore:ready',
      capabilities: ['audio'],
    })

    const onMessage = (event: MessageEvent) => {
      if (!isHostMessage(event.data)) return
      if (event.data.type === 'encore:set-volume') {
        chiptune.setVolume(event.data.volume)
      } else if (event.data.type === 'encore:set-muted') {
        chiptune.setMuted(event.data.muted)
        setMuted(event.data.muted)
      }
    }

    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  const handleToggleMute = useCallback(() => {
    const next = !chiptune.isMuted()
    chiptune.setMuted(next)
    setMuted(next)
  }, [])

  const handleStart = useCallback(() => {
    window.focus()
    engineRef.current?.startGame()
  }, [])

  const handleRestart = useCallback(() => {
    window.focus()
    engineRef.current?.restartGame()
  }, [])

  const handleAdvanceDialogue = useCallback(() => {
    engineRef.current?.advanceDialogue()
  }, [])

  // Keyboard bindings (prevent default scroll & keep controls crisp)
  useEffect(() => {
    const mapKey = (code: string): 'left' | 'right' | 'jump' | 'sprint' | 'fire' | null => {
      switch (code) {
        case 'ArrowLeft':
        case 'KeyA':
          return 'left'
        case 'ArrowRight':
        case 'KeyD':
          return 'right'
        case 'Space':
        case 'ArrowUp':
        case 'KeyW':
        case 'KeyX':
        case 'KeyK':
          return 'jump'
        case 'ShiftLeft':
        case 'ShiftRight':
        case 'KeyZ':
        case 'KeyJ':
          return 'sprint'
        case 'KeyF':
          return 'fire'
        default:
          return null
      }
    }

    const onKeyDown = (event: KeyboardEvent) => {
      const engine = engineRef.current
      if (!engine) return

      const phase = engine.getPhase()

      if (phase === 'title' && (event.code === 'Enter' || event.code === 'Space')) {
        event.preventDefault()
        engine.startGame()
        return
      }

      if (phase === 'gameover' && (event.code === 'Enter' || event.code === 'Space')) {
        event.preventDefault()
        engine.restartGame()
        return
      }

      if (phase === 'victory-dialogue' && (event.code === 'Enter' || event.code === 'Space')) {
        event.preventDefault()
        engine.advanceDialogue()
        return
      }

      if (event.code === 'KeyP' || event.code === 'Escape') {
        event.preventDefault()
        engine.togglePause()
        return
      }

      if (event.code === 'KeyR' && phase !== 'title') {
        event.preventDefault()
        engine.restartGame()
        return
      }

      if (event.code === 'KeyM') {
        event.preventDefault()
        handleToggleMute()
        return
      }

      const mapped = mapKey(event.code)
      if (mapped) {
        event.preventDefault()
        if (!event.repeat) {
          engine.setKeyInput(mapped, true)
        }
      }
    }

    const onKeyUp = (event: KeyboardEvent) => {
      const engine = engineRef.current
      if (!engine) return
      const mapped = mapKey(event.code)
      if (mapped) {
        event.preventDefault()
        engine.setKeyInput(mapped, false)
      }
    }

    const onBlur = () => {
      engineRef.current?.clearInputs()
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        engineRef.current?.clearInputs()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [handleToggleMute])

  // Ensure any held touch/keyboard inputs are cleared whenever leaving active gameplay
  useEffect(() => {
    if (hud.phase !== 'playing') {
      engineRef.current?.clearInputs()
    }
  }, [hud.phase])

  const bindTouchKey = (key: 'left' | 'right' | 'jump' | 'sprint') => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault()
      chiptune.unlock()
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        // Ignore if pointer capture is unsupported
      }
      engineRef.current?.setKeyInput(key, true)
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault()
      engineRef.current?.setKeyInput(key, false)
    },
    onPointerCancel: () => {
      engineRef.current?.setKeyInput(key, false)
    },
    onLostPointerCapture: () => {
      engineRef.current?.setKeyInput(key, false)
    },
  })

  const currentLine = VICTORY_DIALOGUE[hud.dialogueIndex] ?? VICTORY_DIALOGUE[0]

  return (
    <main
      className="game-shell"
      onClick={() => {
        window.focus()
      }}
    >
      <div ref={stageFrameRef} className="game-stage-frame">
        <canvas
          ref={canvasRef}
          height={VIEW_HEIGHT}
          className="game-canvas"
          aria-label="超級萬安 1-1 像素橫向捲軸遊戲畫布"
        />

        {/* In-Screen Top-Left Icon Controls (Pause / Restart / Sound) */}
        {hud.phase !== 'title' && (
          <div
            className="game-hud-actions"
            role="toolbar"
            aria-label="遊戲控制"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className={`hud-icon-btn${hud.phase === 'paused' ? ' is-active' : ''}`}
              onClick={() => engineRef.current?.togglePause()}
              disabled={hud.phase !== 'playing' && hud.phase !== 'paused'}
              aria-label={hud.phase === 'paused' ? '繼續遊戲 (P)' : '暫停遊戲 (P)'}
              title={hud.phase === 'paused' ? '繼續遊戲 (P)' : '暫停遊戲 (P)'}
            >
              {hud.phase === 'paused' ? (
                <Play size={15} strokeWidth={2.6} />
              ) : (
                <Pause size={15} strokeWidth={2.6} />
              )}
            </button>
            <button
              type="button"
              className="hud-icon-btn"
              onClick={handleRestart}
              aria-label="重新開始 (R)"
              title="重新開始 (R)"
            >
              <RotateCcw size={15} strokeWidth={2.6} />
            </button>
            <button
              type="button"
              className={`hud-icon-btn${muted ? ' is-muted' : ''}`}
              onClick={handleToggleMute}
              aria-label={muted ? '開啟音效 (M)' : '靜音 (M)'}
              title={muted ? '開啟音效 (M)' : '靜音 (M)'}
            >
              {muted ? (
                <VolumeX size={15} strokeWidth={2.6} />
              ) : (
                <Volume2 size={15} strokeWidth={2.6} />
              )}
            </button>
          </div>
        )}

        {/* Title Overlay */}
        {hud.phase === 'title' && (
          <div className="game-overlay">
            <div className="pixel-card title-card">
              <div className="title-badge">CH 2028 · WORLD 1-1</div>
              <h1 className="title-heading">超級萬安 1-1</h1>
              <p className="title-sub">台北市政府出發 → 台北地標巡禮 → 輝達總部遇見黃仁勳</p>

              <div className="title-cast">
                <div className="cast-chip">
                  <img src={portraits.wananSprite} alt="像素蔣萬安" className="pixel-art" />
                  <span>像素蔣萬安</span>
                </div>
                <span className="cast-arrow">▶ 1-1 ▶</span>
                <div className="cast-chip">
                  <img src={portraits.jensenSprite} alt="像素黃仁勳" className="pixel-art" />
                  <span>像素黃仁勳</span>
                </div>
              </div>

              <button id="btn-game-start" type="button" className="pixel-btn primary" onClick={handleStart}>
                ▶ 開始挑戰 1-1
              </button>

              <div className="controls-hint">
                <span>移動：← → / A D</span>
                <span>跳躍：Space / ↑ / W</span>
                <span>衝刺 / 射擊：Shift / Z / F</span>
              </div>
            </div>
          </div>
        )}

        {/* Paused Overlay */}
        {hud.phase === 'paused' && (
          <div className="game-overlay">
            <div className="pixel-card compact-card">
              <h2 className="overlay-title">PAUSED · 遊戲暫停</h2>
              <div className="overlay-actions">
                <button
                  type="button"
                  className="pixel-btn primary"
                  onClick={() => engineRef.current?.togglePause()}
                >
                  繼續遊戲 (P)
                </button>
                <button type="button" className="pixel-btn" onClick={handleRestart}>
                  重新開始 (R)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Game Over Overlay */}
        {hud.phase === 'gameover' && (
          <div className="game-overlay">
            <div className="pixel-card compact-card">
              <h2 className="overlay-title danger">GAME OVER</h2>
              <p className="overlay-score">最終分數：{String(hud.score).padStart(6, '0')}</p>
              <button type="button" className="pixel-btn primary" onClick={handleRestart}>
                ↺ 再挑戰一次 (ENTER)
              </button>
            </div>
          </div>
        )}

        {/* Victory Encounter Dialogue with Pixel Jensen Huang */}
        {hud.phase === 'victory-dialogue' && (
          <div className="victory-dialogue-wrap">
            {!hud.dialogueFinished ? (
              <div
                className="pixel-dialogue-box"
                role="button"
                tabIndex={0}
                onClick={handleAdvanceDialogue}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') handleAdvanceDialogue()
                }}
              >
                <div className="dialogue-portrait-frame">
                  <img
                    src={currentLine.speaker === 'jensen' ? portraits.jensen : portraits.wanan}
                    alt={currentLine.name}
                    className="pixel-art dialogue-portrait"
                  />
                </div>
                <div className="dialogue-body">
                  <div className={`dialogue-speaker ${currentLine.speaker}`}>
                    {currentLine.name}
                    <span className="dialogue-step">
                      ({hud.dialogueIndex + 1}/{VICTORY_DIALOGUE.length})
                    </span>
                  </div>
                  <p className="dialogue-text">{currentLine.text}</p>
                  <div className="dialogue-next">點擊或按 SPACE 繼續 ▼</div>
                </div>
              </div>
            ) : (
              <div className="pixel-card clear-card">
                <div className="clear-header">
                  <img src={portraits.wanan} alt="像素蔣萬安" className="pixel-art clear-avatar" />
                  <div>
                    <div className="title-badge green">STAGE 1-1 CLEAR!</div>
                    <h2 className="clear-title">成功遇見像素黃仁勳！</h2>
                  </div>
                  <img src={portraits.jensen} alt="像素黃仁勳" className="pixel-art clear-avatar" />
                </div>

                <div className="clear-stats">
                  <div>
                    <span>旗桿加分</span>
                    <strong>+{hud.flagBonus}</strong>
                  </div>
                  <div>
                    <span>剩餘時間獎勵</span>
                    <strong>+{hud.timeBonus}</strong>
                  </div>
                  <div>
                    <span>總分</span>
                    <strong>{String(hud.score).padStart(6, '0')}</strong>
                  </div>
                </div>

                <button type="button" className="pixel-btn green" onClick={handleRestart}>
                  ↺ 再玩一次 WORLD 1-1
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Desktop-only optional virtual gamepad toggle */}
      {!isMobileTouch && (
        <div className="game-utility-bar">
          <button type="button" className="util-btn" onClick={() => setDesktopTouchPad((v) => !v)}>
            {desktopTouchPad ? '隱藏按鍵' : '虛擬手把'}
          </button>
        </div>
      )}

      {/* Touch / On-Screen Controls (always shown on mobile/touch; optional toggle on desktop) */}
      {(isMobileTouch || desktopTouchPad) && hud.phase === 'playing' && (
        <div className="touch-pad-layer" aria-label="虛擬遊戲手把">
          <div className="touch-dpad">
            <button type="button" className="touch-btn" {...bindTouchKey('left')} aria-label="向左走">
              ◀
            </button>
            <button type="button" className="touch-btn" {...bindTouchKey('right')} aria-label="向右走">
              ▶
            </button>
          </div>
          <div className="touch-actions">
            <button
              type="button"
              className={`touch-btn sprint${hud.playerForm === 'fire' ? ' is-fire' : ''}`}
              {...bindTouchKey('sprint')}
            >
              {hud.playerForm === 'fire' ? 'B 藍莓' : 'B 衝刺'}
            </button>
            <button type="button" className="touch-btn jump" {...bindTouchKey('jump')}>
              A 跳躍
            </button>
          </div>
        </div>
      )}
    </main>
  )
}
