import { chiptune } from './chiptune'
import {
  CASTLE_COL,
  CHECKPOINT_COL,
  FLAGPOLE_COL,
  GROUND_ROW,
  JENSEN_COL,
  LEVEL_PITS,
  VICTORY_DIALOGUE,
  buildLevel11,
  colToX,
  isSolidTile,
  rowToY,
  tileKey,
} from './level11'
import type { LevelData } from './level11'
import { getSpriteBank } from './sprites'
import type { SpriteBank } from './sprites'
import { drawTaipeiCityBackdrop, getTaipeiBackdrop } from './taipeiBackdrop'
import type { TaipeiBackdropBank } from './taipeiBackdrop'
import { LEVEL_ROWS, TILE_SIZE, VIEW_HEIGHT, VIEW_WIDTH } from './types'
import type {
  BlockBump,
  BrickDebris,
  ConfettiPixel,
  EnemyState,
  FloatingScore,
  GameHudSnapshot,
  GamePhase,
  InputState,
  PlayerState,
  PopCoin,
  PowerUpItem,
  Projectile,
  TileKind,
} from './types'

const FIXED_DT = 1 / 60
const WALK_MAX_SPEED = 108
const SPRINT_MAX_SPEED = 158
const GROUND_ACCEL = 640
const AIR_ACCEL = 420
const GROUND_FRICTION = 760
const SKID_DECEL = 1180
const JUMP_VELOCITY = -296
const GRAVITY_RISE_HELD = 520
const GRAVITY_FALL = 1020
const MAX_FALL_SPEED = 360
const COYOTE_TIME = 0.095
const JUMP_BUFFER_TIME = 0.11

const SMALL_W = 12
const SMALL_H = 20
const SUPER_W = 12
const SUPER_H = 26

const CONFETTI_COLORS = ['#76B900', '#E02838', '#0052B4', '#F5B82E', '#181B24', '#3CE3B4']

export class SuperWananEngine {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private sprites: SpriteBank
  private backdrop: TaipeiBackdropBank
  private onHudChange: (snapshot: GameHudSnapshot) => void
  private viewWidth = VIEW_WIDTH

  private level!: LevelData
  private player!: PlayerState
  private enemies: EnemyState[] = []
  private items: PowerUpItem[] = []
  private projectiles: Projectile[] = []
  private popCoins: PopCoin[] = []
  private debris: BrickDebris[] = []
  private scores: FloatingScore[] = []
  private confetti: ConfettiPixel[] = []
  private bumps: BlockBump[] = []

  private phase: GamePhase = 'title'
  private score = 0
  private coins = 0
  private lives = 3
  private timeLeft = 400
  private timeAccum = 0
  private cameraX = 0
  private animClock = 0
  private checkpointReached = false
  private ribbonCutTime = -1
  private nextEntityId = 1

  // Flagpole & Jensen victory sequence state
  private flagY = 54
  private flagBonus = 0
  private timeBonus = 0
  private dialogueIndex = 0
  private dialogueFinished = false
  private confettiTimer = 0

  private input: InputState = {
    left: false,
    right: false,
    jump: false,
    jumpJustPressed: false,
    sprint: false,
    fireJustPressed: false,
  }

  private rafId: number | null = null
  private lastTimestamp = 0
  private accumulator = 0
  private lastHudPush = 0

  constructor(canvas: HTMLCanvasElement, onHudChange: (snapshot: GameHudSnapshot) => void) {
    this.canvas = canvas
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context')
    }
    this.ctx = ctx
    this.ctx.imageSmoothingEnabled = false
    this.sprites = getSpriteBank()
    this.backdrop = getTaipeiBackdrop()
    this.onHudChange = onHudChange

    this.resetFullGame('title')
  }

  public setViewWidth(nextWidth: number): void {
    const clamped = Math.round(Math.max(360, Math.min(580, nextWidth)) / 2) * 2
    if (clamped === this.viewWidth && this.canvas.width === clamped) return
    this.viewWidth = clamped
    this.canvas.width = clamped
    this.ctx.imageSmoothingEnabled = false
    const maxCamX = Math.max(0, this.level.cols * TILE_SIZE - this.viewWidth)
    if (this.cameraX > maxCamX) {
      this.cameraX = maxCamX
    }
  }

  public startLoop(): void {
    if (this.rafId !== null) return
    this.lastTimestamp = performance.now()
    const tick = (now: number) => {
      const frameDt = Math.min(0.05, Math.max(0, (now - this.lastTimestamp) / 1000))
      this.lastTimestamp = now

      this.accumulator += frameDt
      while (this.accumulator >= FIXED_DT) {
        this.step(FIXED_DT)
        this.accumulator -= FIXED_DT
      }

      this.render()

      if (now - this.lastHudPush > 90) {
        this.pushHud()
        this.lastHudPush = now
      }

      this.rafId = window.requestAnimationFrame(tick)
    }
    this.rafId = window.requestAnimationFrame(tick)
  }

  public destroy(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
    chiptune.stopBgm()
  }

  public setKeyInput(key: 'left' | 'right' | 'jump' | 'sprint' | 'fire', pressed: boolean): void {
    if (pressed && this.phase !== 'playing') return
    if (key === 'fire') {
      if (pressed) {
        this.input.fireJustPressed = true
      }
      return
    }
    if (key === 'jump' && pressed && !this.input.jump) {
      this.input.jumpJustPressed = true
    }
    if (key === 'sprint' && pressed && !this.input.sprint) {
      this.input.fireJustPressed = true
    }
    this.input[key] = pressed
  }

  public clearInputs(): void {
    this.input.left = false
    this.input.right = false
    this.input.jump = false
    this.input.jumpJustPressed = false
    this.input.sprint = false
    this.input.fireJustPressed = false
  }

  public startGame(): void {
    chiptune.unlock()
    this.resetFullGame('playing')
    chiptune.startBgm()
    this.pushHud()
  }

  public restartGame(): void {
    chiptune.unlock()
    this.resetFullGame('playing')
    chiptune.startBgm()
    this.pushHud()
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused'
      this.clearInputs()
      chiptune.stopBgm()
      this.pushHud()
    } else if (this.phase === 'paused') {
      this.phase = 'playing'
      this.clearInputs()
      chiptune.startBgm()
      this.pushHud()
    }
  }

  public advanceDialogue(): void {
    if (this.phase !== 'victory-dialogue') return
    if (this.dialogueIndex < VICTORY_DIALOGUE.length - 1) {
      this.dialogueIndex += 1
      chiptune.playTalkBlip(VICTORY_DIALOGUE[this.dialogueIndex].speaker === 'jensen')
      this.spawnConfettiBurst(colToX(JENSEN_COL) + 10, rowToY(GROUND_ROW) - 34, 24)
    } else {
      this.dialogueFinished = true
    }
    this.pushHud()
  }

  public getPhase(): GamePhase {
    return this.phase
  }

  private resetFullGame(targetPhase: GamePhase): void {
    this.score = 0
    this.coins = 0
    this.lives = 3
    this.checkpointReached = false
    this.ribbonCutTime = -1
    this.flagBonus = 0
    this.timeBonus = 0
    this.dialogueIndex = 0
    this.dialogueFinished = false
    this.loadStageAtSpawn(targetPhase, false)
  }

  private loadStageAtSpawn(targetPhase: GamePhase, useCheckpoint: boolean): void {
    this.clearInputs()
    chiptune.setStarMode(false)
    this.level = buildLevel11()
    this.timeLeft = 400
    this.timeAccum = 0
    this.flagY = 54
    this.ribbonCutTime = useCheckpoint ? 2 : -1
    this.items = []
    this.projectiles = []
    this.popCoins = []
    this.debris = []
    this.scores = []
    this.confetti = []
    this.bumps = []
    this.nextEntityId = 1

    const spawnCol = useCheckpoint ? CHECKPOINT_COL : 3
    const spawnX = colToX(spawnCol)
    const spawnY = rowToY(GROUND_ROW) - SMALL_H

    this.player = {
      x: spawnX,
      y: spawnY,
      vx: 0,
      vy: 0,
      w: SMALL_W,
      h: SMALL_H,
      facing: 1,
      onGround: true,
      form: 'small',
      invulnTimer: 0,
      starTimer: 0,
      starCombo: 0,
      shootTimer: 0,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      jumpHeld: false,
      walkAnimTime: 0,
      skidding: false,
      deadVy: 0,
      deadTimer: 0,
    }

    this.cameraX = Math.max(0, spawnX - 80)

    this.enemies = this.level.enemySpawns
      .filter((spawn) => !useCheckpoint || spawn.col >= CHECKPOINT_COL + 3)
      .map((spawn) => {
        const startY = rowToY(spawn.row)
        return {
          id: this.nextEntityId++,
          kind: spawn.kind,
          x: colToX(spawn.col),
          y: startY,
          baseY: startY,
          vx: spawn.kind === 'bluebird' ? -56 : -38,
          vy: 0,
          w: 14,
          h: spawn.kind === 'bluebird' ? 12 : 15,
          facing: -1,
          active: false,
          alive: true,
          squishTimer: 0,
          shellMode: 'walking',
          animTime: spawn.kind === 'bluebird' ? (spawn.col % 5) * 1.1 : 0,
          comboCount: 0,
          hopTimer: spawn.kind === 'koopa' ? 0.85 : 0,
        }
      })

    this.phase = targetPhase
    this.pushHud()
  }

  private pushHud(): void {
    this.onHudChange({
      phase: this.phase,
      score: this.score,
      coins: this.coins,
      lives: this.lives,
      timeLeft: this.timeLeft,
      playerForm: this.player.form,
      dialogueIndex: this.dialogueIndex,
      dialogueFinished: this.dialogueFinished,
      flagBonus: this.flagBonus,
      timeBonus: this.timeBonus,
      checkpointReached: this.checkpointReached,
      muted: chiptune.isMuted(),
    })
  }

  // ============================================================================
  // SIMULATION STEP (60Hz)
  // ============================================================================

  private step(dt: number): void {
    this.animClock += dt

    if (this.phase === 'title' || this.phase === 'paused' || this.phase === 'gameover') {
      this.input.jumpJustPressed = false
      this.input.fireJustPressed = false
      return
    }

    this.updateEffects(dt)

    if (this.phase === 'dying') {
      this.stepDying(dt)
      this.input.jumpJustPressed = false
      this.input.fireJustPressed = false
      return
    }

    if (this.phase === 'flag-slide') {
      this.stepFlagSlide(dt)
      this.input.jumpJustPressed = false
      this.input.fireJustPressed = false
      return
    }

    if (this.phase === 'walk-to-jensen') {
      this.stepWalkToJensen(dt)
      this.input.jumpJustPressed = false
      this.input.fireJustPressed = false
      return
    }

    if (this.phase === 'victory-dialogue') {
      this.confettiTimer += dt
      if (this.confettiTimer > 1.35) {
        this.confettiTimer = 0
        this.spawnConfettiBurst(colToX(JENSEN_COL) + 10, rowToY(GROUND_ROW) - 42, 16)
      }
      this.input.jumpJustPressed = false
      this.input.fireJustPressed = false
      return
    }

    // Active gameplay (`playing`)
    this.timeAccum += dt
    if (this.timeAccum >= 0.65) {
      this.timeAccum -= 0.65
      this.timeLeft = Math.max(0, this.timeLeft - 1)
      if (this.timeLeft === 0) {
        this.triggerDeath()
        return
      }
    }

    this.stepPlayer(dt)
    this.stepItems(dt)
    this.stepProjectiles(dt)
    this.stepEnemies(dt)
    this.checkFlagpoleTrigger()

    // Advance ceremonial ribbon-cutting animation after saving
    if (this.ribbonCutTime >= 0) {
      this.ribbonCutTime += dt
    }

    // Ceremonial ribbon-cutting checkpoint directly in front of Taipei Dome!
    if (!this.checkpointReached && this.player.x + this.player.w >= colToX(CHECKPOINT_COL) + 4) {
      this.checkpointReached = true
      this.ribbonCutTime = 0
      const cutX = colToX(CHECKPOINT_COL) + 6
      const cutY = rowToY(GROUND_ROW) - 24
      this.spawnConfettiBurst(cutX, cutY, 38)
      this.spawnFloatingScore(cutX, cutY - 12, '剪綵存檔!', '#FFE259')
      chiptune.playRibbonCut()
    }

    // Smooth camera following player forward (and gently allowing slight backtrack)
    const maxCamX = Math.max(0, this.level.cols * TILE_SIZE - this.viewWidth)
    const desiredCamX = Math.max(0, Math.min(maxCamX, this.player.x - this.viewWidth * 0.36))
    if (desiredCamX > this.cameraX) {
      this.cameraX = desiredCamX
    } else if (this.player.x < this.cameraX + 24) {
      this.cameraX = Math.max(0, this.player.x - 24)
    }

    this.input.jumpJustPressed = false
    this.input.fireJustPressed = false
  }

  private stepPlayer(dt: number): void {
    const p = this.player

    if (p.invulnTimer > 0) {
      p.invulnTimer = Math.max(0, p.invulnTimer - dt)
    }

    if (p.shootTimer > 0) {
      p.shootTimer = Math.max(0, p.shootTimer - dt)
    }

    if (p.starTimer > 0) {
      p.starTimer = Math.max(0, p.starTimer - dt)
      if (p.starTimer === 0) {
        p.starCombo = 0
        chiptune.setStarMode(false)
      }
    }

    // White-hair Grass Power: shoot bouncing blueberries! (Max 2 on screen, authentic SMB limit)
    if (p.form === 'fire' && this.input.fireJustPressed && this.projectiles.length < 2) {
      this.projectiles.push({
        id: this.nextEntityId++,
        x: p.facing >= 0 ? p.x + p.w - 1 : p.x - 7,
        y: p.y + 8,
        vx: p.facing * 228,
        vy: 85,
        w: 8,
        h: 8,
        life: 2.6,
        animTime: 0,
      })
      p.shootTimer = 0.14
      chiptune.playFireball()
    }

    // Horizontal movement
    const maxSpeed = this.input.sprint ? SPRINT_MAX_SPEED : WALK_MAX_SPEED
    const moveDir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0)
    p.skidding = false

    if (moveDir !== 0) {
      const reversing = p.vx !== 0 && Math.sign(p.vx) !== moveDir
      if (reversing && p.onGround) {
        p.skidding = true
        p.vx += moveDir * SKID_DECEL * dt
      } else {
        const accel = p.onGround ? GROUND_ACCEL : AIR_ACCEL
        p.vx += moveDir * accel * dt
      }
      if (Math.abs(p.vx) > maxSpeed) {
        p.vx = Math.sign(p.vx) * maxSpeed
      }
      p.facing = moveDir > 0 ? 1 : -1
    } else if (p.onGround) {
      if (Math.abs(p.vx) <= GROUND_FRICTION * dt) {
        p.vx = 0
      } else {
        p.vx -= Math.sign(p.vx) * GROUND_FRICTION * dt
      }
    } else {
      // Gentle air drag
      p.vx *= 0.992
    }

    // Coyote time & jump buffering
    if (p.onGround) {
      p.coyoteTimer = COYOTE_TIME
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt)
    }

    if (this.input.jumpJustPressed) {
      p.jumpBufferTimer = JUMP_BUFFER_TIME
    } else {
      p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt)
    }

    if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
      p.vy = JUMP_VELOCITY - Math.min(24, Math.abs(p.vx) * 0.14)
      p.onGround = false
      p.coyoteTimer = 0
      p.jumpBufferTimer = 0
      p.jumpHeld = true
      chiptune.playJump(p.form !== 'small')
    }

    if (!this.input.jump) {
      p.jumpHeld = false
    }

    // Variable jump gravity
    const gravity = p.vy < 0 && p.jumpHeld ? GRAVITY_RISE_HELD : GRAVITY_FALL
    p.vy = Math.min(MAX_FALL_SPEED, p.vy + gravity * dt)

    // Move horizontally + collide with solid tiles
    p.x += p.vx * dt
    if (p.x < 0) {
      p.x = 0
      p.vx = 0
    }
    this.resolveHorizontalTiles(p)

    // Move vertically + collide with solid tiles
    p.y += p.vy * dt
    p.onGround = false
    this.resolvePlayerVerticalTiles(p)

    // Walk animation clock
    if (p.onGround && Math.abs(p.vx) > 8) {
      p.walkAnimTime += dt * (4 + Math.abs(p.vx) * 0.065)
    } else {
      p.walkAnimTime = 0
    }

    // Fell into the orange-and-white striped water pit!
    if (p.y + p.h > rowToY(GROUND_ROW) + 16 || p.y > VIEW_HEIGHT + 24) {
      this.spawnWaterSplash(p.x + p.w / 2, rowToY(GROUND_ROW) + 6, 18)
      this.triggerDeath()
    }
  }

  private resolveHorizontalTiles(entity: { x: number; y: number; w: number; h: number; vx: number }): boolean {
    let hitWall = false
    const topRow = Math.floor((entity.y + 1) / TILE_SIZE)
    const bottomRow = Math.floor((entity.y + entity.h - 1) / TILE_SIZE)

    if (entity.vx > 0) {
      const rightCol = Math.floor((entity.x + entity.w) / TILE_SIZE)
      for (let r = topRow; r <= bottomRow; r += 1) {
        if (this.isSolidAt(rightCol, r)) {
          entity.x = rightCol * TILE_SIZE - entity.w
          entity.vx = 0
          hitWall = true
          break
        }
      }
    } else if (entity.vx < 0) {
      const leftCol = Math.floor(entity.x / TILE_SIZE)
      for (let r = topRow; r <= bottomRow; r += 1) {
        if (this.isSolidAt(leftCol, r)) {
          entity.x = (leftCol + 1) * TILE_SIZE
          entity.vx = 0
          hitWall = true
          break
        }
      }
    }

    return hitWall
  }

  private resolvePlayerVerticalTiles(p: PlayerState): void {
    const leftCol = Math.floor((p.x + 1) / TILE_SIZE)
    const rightCol = Math.floor((p.x + p.w - 1) / TILE_SIZE)

    if (p.vy >= 0) {
      const bottomRow = Math.floor((p.y + p.h) / TILE_SIZE)
      for (let c = leftCol; c <= rightCol; c += 1) {
        if (this.isSolidAt(c, bottomRow)) {
          p.y = bottomRow * TILE_SIZE - p.h
          p.vy = 0
          p.onGround = true
          break
        }
      }
    } else {
      const topRow = Math.floor(p.y / TILE_SIZE)
      const hitCols: number[] = []
      for (let c = leftCol; c <= rightCol; c += 1) {
        if (this.isSolidAt(c, topRow)) {
          hitCols.push(c)
        }
      }

      if (hitCols.length > 0) {
        // Classic Mario corner nudge when barely clipping one block edge
        if (hitCols.length === 1) {
          const hitCol = hitCols[0]
          const tileLeft = hitCol * TILE_SIZE
          const tileRight = tileLeft + TILE_SIZE
          const overlapRight = p.x + p.w - tileLeft
          const overlapLeft = tileRight - p.x
          if (overlapRight > 0 && overlapRight <= 4 && !this.isSolidAt(hitCol - 1, topRow)) {
            p.x = tileLeft - p.w
            return
          }
          if (overlapLeft > 0 && overlapLeft <= 4 && !this.isSolidAt(hitCol + 1, topRow)) {
            p.x = tileRight
            return
          }
        }

        // Hit block closest to player's horizontal center
        const centerX = p.x + p.w / 2
        let targetCol = hitCols[0]
        let bestDist = Infinity
        for (const c of hitCols) {
          const dist = Math.abs(c * TILE_SIZE + TILE_SIZE / 2 - centerX)
          if (dist < bestDist) {
            bestDist = dist
            targetCol = c
          }
        }

        p.y = (topRow + 1) * TILE_SIZE
        p.vy = 20
        this.hitBlockFromBelow(targetCol, topRow)
      }
    }
  }

  private hitBlockFromBelow(col: number, row: number): void {
    const tile = this.getTile(col, row)
    if (tile === 'empty') return

    // Defeat any enemy standing on top of the bumped block!
    const blockLeft = col * TILE_SIZE
    const blockRight = blockLeft + TILE_SIZE
    const blockTop = row * TILE_SIZE
    for (const enemy of this.enemies) {
      if (!enemy.alive || !enemy.active) continue
      const onTop =
        enemy.x + enemy.w > blockLeft - 2 &&
        enemy.x < blockRight + 2 &&
        Math.abs(enemy.y + enemy.h - blockTop) <= 6
      if (onTop) {
        enemy.alive = false
        enemy.squishTimer = 0.01
        this.score += 100
        chiptune.playStomp()
        this.spawnFloatingScore(enemy.x, enemy.y - 6, '100')
      }
    }

    if (tile === 'question-coin') {
      this.setTile(col, row, 'used')
      this.addBump(col, row)
      this.collectPopCoin(col, row)
      return
    }

    if (tile === 'question-multicoin') {
      const key = tileKey(col, row)
      const remaining = (this.level.multiCoinCounts.get(key) ?? 1) - 1
      this.addBump(col, row)
      this.collectPopCoin(col, row)
      if (remaining <= 0) {
        this.setTile(col, row, 'used')
        this.level.multiCoinCounts.delete(key)
      } else {
        this.level.multiCoinCounts.set(key, remaining)
      }
      return
    }

    if (tile === 'question-powerup') {
      this.setTile(col, row, 'used')
      this.addBump(col, row)
      if (this.player.form === 'small') {
        this.spawnMushroom(col, row)
      } else {
        this.spawnFlower(col, row)
      }
      chiptune.playPowerUpAppear()
      return
    }

    if (tile === 'brick-star') {
      this.setTile(col, row, 'used')
      this.addBump(col, row)
      this.spawnStar(col, row)
      chiptune.playPowerUpAppear()
      return
    }

    if (tile === 'brick') {
      if (this.player.form !== 'small') {
        this.setTile(col, row, 'empty')
        this.score += 50
        chiptune.playBrickBreak()
        this.spawnBrickDebris(col * TILE_SIZE, row * TILE_SIZE)
      } else {
        this.addBump(col, row)
        chiptune.playBump()
      }
      return
    }

    chiptune.playBump()
  }

  private collectPopCoin(col: number, row: number): void {
    this.coins += 1
    this.score += 200
    if (this.coins >= 100) {
      this.coins -= 100
      this.lives += 1
      this.spawnFloatingScore(col * TILE_SIZE, row * TILE_SIZE - 14, '1UP!', '#24B44B')
    } else {
      this.spawnFloatingScore(col * TILE_SIZE, row * TILE_SIZE - 10, '200')
    }
    this.popCoins.push({
      x: col * TILE_SIZE + 2,
      y: row * TILE_SIZE - 10,
      vy: -190,
      life: 0.42,
    })
    chiptune.playCoin()
  }

  private spawnMushroom(col: number, row: number): void {
    this.items.push({
      id: this.nextEntityId++,
      kind: 'mushroom',
      x: col * TILE_SIZE + 1,
      y: row * TILE_SIZE,
      vx: 46,
      vy: 0,
      w: 14,
      h: 14,
      emergeStartY: row * TILE_SIZE,
      emerging: true,
      collected: false,
    })
  }

  private spawnFlower(col: number, row: number): void {
    this.items.push({
      id: this.nextEntityId++,
      kind: 'flower',
      x: col * TILE_SIZE + 1,
      y: row * TILE_SIZE,
      vx: 0,
      vy: 0,
      w: 14,
      h: 14,
      emergeStartY: row * TILE_SIZE,
      emerging: true,
      collected: false,
    })
  }

  private spawnStar(col: number, row: number): void {
    this.items.push({
      id: this.nextEntityId++,
      kind: 'star',
      x: col * TILE_SIZE + 1,
      y: row * TILE_SIZE,
      vx: 66,
      vy: 0,
      w: 14,
      h: 14,
      emergeStartY: row * TILE_SIZE,
      emerging: true,
      collected: false,
    })
  }

  private stepItems(dt: number): void {
    const p = this.player
    for (const item of this.items) {
      if (item.collected) continue

      if (item.emerging) {
        item.y -= 28 * dt
        if (item.y <= item.emergeStartY - TILE_SIZE) {
          item.y = item.emergeStartY - TILE_SIZE
          item.emerging = false
          if (item.kind === 'star') {
            item.vy = -195
          }
        }
      } else if (item.kind !== 'flower') {
        item.vy = Math.min(MAX_FALL_SPEED, item.vy + GRAVITY_FALL * dt)
        const prevVx = item.vx
        item.x += item.vx * dt
        if (this.resolveHorizontalTiles(item)) {
          item.vx = -prevVx
        }
        item.y += item.vy * dt
        const landed = this.resolveSimpleVerticalTiles(item)
        if (landed && item.kind === 'star') {
          item.vy = -215
        }
      }

      if (this.overlaps(p, item)) {
        item.collected = true
        this.score += 1000
        chiptune.playPowerUpCollect()
        if (item.kind === 'star') {
          p.starTimer = 11
          p.starCombo = 0
          chiptune.setStarMode(true)
          this.spawnFloatingScore(p.x, p.y - 10, '無敵!', '#FFE259')
          this.spawnConfettiBurst(p.x + p.w / 2, p.y + p.h / 2, 18)
        } else if (item.kind === 'flower') {
          if (p.form === 'small') {
            const prevBottom = p.y + p.h
            p.h = SUPER_H
            p.w = SUPER_W
            p.y = prevBottom - p.h
          }
          p.form = 'fire'
          this.spawnFloatingScore(p.x, p.y - 10, '藍莓射擊!', '#8FA0FF')
          this.spawnBerrySplash(p.x + p.w / 2, p.y + p.h / 2, 18, [
            '#FFFFFF',
            '#32B848',
            '#3B46C4',
            '#8FA0FF',
          ])
          this.pushHud()
        } else if (p.form === 'small') {
          const prevBottom = p.y + p.h
          p.form = 'super'
          p.h = SUPER_H
          p.w = SUPER_W
          p.y = prevBottom - p.h
          this.spawnFloatingScore(p.x, p.y - 10, 'SUPER!', '#0052B4')
          this.pushHud()
        } else {
          this.spawnFloatingScore(p.x, p.y - 10, '1000', '#F5B82E')
        }
      }
    }

    this.items = this.items.filter((i) => !i.collected && i.y < VIEW_HEIGHT + 40)
  }

  private stepProjectiles(dt: number): void {
    const aliveList: Projectile[] = []

    for (const proj of this.projectiles) {
      proj.life -= dt
      proj.animTime += dt * 16
      if (proj.life <= 0) continue

      proj.vy = Math.min(MAX_FALL_SPEED, proj.vy + 880 * dt)
      proj.x += proj.vx * dt
      if (this.resolveHorizontalTiles(proj)) {
        this.spawnBerrySplash(proj.x + 4, proj.y + 4, 8)
        chiptune.playBlueberryPop()
        continue
      }

      proj.y += proj.vy * dt
      if (this.resolveSimpleVerticalTiles(proj)) {
        // Classic bouncing SMB fireball arc!
        proj.vy = -175
      }

      // Splash into orange-white pit water or off-screen cleanup
      if (proj.y + proj.h > rowToY(GROUND_ROW) + 12) {
        this.spawnWaterSplash(proj.x + 4, rowToY(GROUND_ROW) + 6, 6)
        continue
      }
      if (proj.x < this.cameraX - 24 || proj.x > this.cameraX + this.viewWidth + 24) {
        continue
      }

      // Check collision with any active enemy!
      let hitEnemy = false
      for (const enemy of this.enemies) {
        if (!enemy.alive || !enemy.active) continue
        if (this.overlaps(proj, enemy)) {
          hitEnemy = true
          enemy.alive = false
          enemy.squishTimer = 0.65
          enemy.vy = -165
          enemy.vx = Math.sign(proj.vx) * 76
          this.score += 200
          chiptune.playShellKick()
          this.spawnBerrySplash(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, 12)
          this.spawnFloatingScore(enemy.x, enemy.y - 6, '200', '#8FA0FF')
          break
        }
      }

      if (!hitEnemy) {
        aliveList.push(proj)
      }
    }

    this.projectiles = aliveList
  }

  private stepEnemies(dt: number): void {
    const p = this.player
    const wakeEdge = this.cameraX + this.viewWidth + 48

    for (const enemy of this.enemies) {
      if (!enemy.alive) {
        if (enemy.squishTimer > 0) {
          enemy.squishTimer -= dt
          if (enemy.kind === 'bluebird' || enemy.vy !== 0) {
            enemy.x += enemy.vx * dt
            enemy.vy = Math.min(MAX_FALL_SPEED, enemy.vy + 460 * dt)
            enemy.y += enemy.vy * dt
          }
        }
        continue
      }

      if (!enemy.active) {
        if (enemy.x <= wakeEdge) {
          enemy.active = true
        } else {
          continue
        }
      }

      enemy.animTime += dt * 6

      if (enemy.kind === 'bluebird') {
        // Flying Bluebird swoops in a graceful sinusoidal wave through the air
        enemy.x += enemy.vx * dt
        enemy.y = enemy.baseY + Math.sin(enemy.animTime * 0.72) * 15
        enemy.facing = enemy.vx >= 0 ? 1 : -1

        if (enemy.x < this.cameraX - 64 || enemy.x < -32) {
          enemy.alive = false
          enemy.squishTimer = 0
          continue
        }
      } else if (enemy.shellMode !== 'shell-idle') {
        enemy.vy = Math.min(MAX_FALL_SPEED, enemy.vy + GRAVITY_FALL * dt)
        const prevVx = enemy.vx
        enemy.x += enemy.vx * dt
        if (this.resolveHorizontalTiles(enemy)) {
          enemy.vx = -prevVx
          enemy.facing = enemy.vx >= 0 ? 1 : -1
          if (enemy.shellMode === 'shell-sliding') {
            chiptune.playBump()
          }
        }
        enemy.y += enemy.vy * dt
        const grounded = this.resolveSimpleVerticalTiles(enemy)

        // Green Frog (koopa) periodically hops along the street!
        if (enemy.kind === 'koopa' && enemy.shellMode === 'walking' && grounded) {
          enemy.hopTimer -= dt
          if (enemy.hopTimer <= 0) {
            enemy.vy = -126
            enemy.hopTimer = 1.15
          }
        }
      } else {
        enemy.vy = Math.min(MAX_FALL_SPEED, enemy.vy + GRAVITY_FALL * dt)
        enemy.y += enemy.vy * dt
        this.resolveSimpleVerticalTiles(enemy)
      }

      // Ground enemies falling into the orange-and-white striped pit water
      if (enemy.kind !== 'bluebird' && enemy.y + enemy.h > rowToY(GROUND_ROW) + 14) {
        this.spawnWaterSplash(enemy.x + enemy.w / 2, rowToY(GROUND_ROW) + 6, 10)
        enemy.alive = false
        enemy.squishTimer = 0
        continue
      }

      // Sliding frog-ball bowling into other enemies!
      if (enemy.shellMode === 'shell-sliding') {
        for (const other of this.enemies) {
          if (other.id === enemy.id || !other.alive || !other.active) continue
          if (this.overlaps(enemy, other)) {
            other.alive = false
            other.squishTimer = other.kind === 'bluebird' ? 0.65 : 0.05
            if (other.kind === 'bluebird') other.vy = 80
            enemy.comboCount += 1
            const pts = Math.min(1000, 200 * Math.pow(2, enemy.comboCount - 1))
            this.score += pts
            chiptune.playStomp()
            this.spawnFloatingScore(other.x, other.y - 6, String(pts), '#76B900')
          }
        }
      }

      // Player vs Enemy interaction
      if (this.overlaps(p, enemy)) {
        if (p.starTimer > 0) {
          // Starman invincibility: instantly knock out any enemy on touch!
          enemy.alive = false
          enemy.squishTimer = 0.72
          enemy.vy = -175
          enemy.vx = p.facing * 88
          p.starCombo += 1
          const pts = Math.min(1000, 200 * Math.pow(2, p.starCombo - 1))
          this.score += pts
          chiptune.playShellKick()
          this.spawnFloatingScore(enemy.x, enemy.y - 6, String(pts), '#FFE259')
          this.spawnConfettiBurst(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, 8)
          continue
        }

        const playerBottom = p.y + p.h
        const stompThreshold = enemy.y + enemy.h * 0.65
        const isStomping = p.vy > 0 && playerBottom <= stompThreshold + 5

        if (enemy.kind === 'koopa' && enemy.shellMode === 'shell-idle') {
          // Kick stationary curled frog ball!
          const kickDir = p.x + p.w / 2 < enemy.x + enemy.w / 2 ? 1 : -1
          enemy.shellMode = 'shell-sliding'
          enemy.vx = kickDir * 210
          enemy.x += kickDir * 4
          enemy.comboCount = 0
          p.invulnTimer = Math.max(p.invulnTimer, 0.14)
          this.score += 400
          chiptune.playShellKick()
          this.spawnFloatingScore(enemy.x, enemy.y - 8, '400')
        } else if (isStomping) {
          p.vy = -220
          p.onGround = false
          if (enemy.kind === 'goomba') {
            enemy.alive = false
            enemy.squishTimer = 0.45
            this.score += 100
            chiptune.playStomp()
            this.spawnFloatingScore(enemy.x, enemy.y - 6, '100', '#2BA8F5')
          } else if (enemy.kind === 'bluebird') {
            enemy.alive = false
            enemy.squishTimer = 0.7
            enemy.vy = 90
            this.score += 200
            chiptune.playStomp()
            this.spawnFloatingScore(enemy.x, enemy.y - 6, '200', '#0FA39A')
          } else if (enemy.shellMode === 'walking') {
            enemy.shellMode = 'shell-idle'
            enemy.vx = 0
            this.score += 200
            chiptune.playStomp()
            this.spawnFloatingScore(enemy.x, enemy.y - 6, '200', '#32B848')
          } else {
            // Stop sliding frog ball
            enemy.shellMode = 'shell-idle'
            enemy.vx = 0
            chiptune.playStomp()
          }
        } else if (p.invulnTimer <= 0) {
          this.damagePlayer()
          return
        }
      }
    }

    this.enemies = this.enemies.filter((e) => e.alive || e.squishTimer > 0)
  }

  private damagePlayer(): void {
    const p = this.player
    if (p.form === 'fire') {
      p.form = 'super'
      p.invulnTimer = 1.6
      chiptune.playShrink()
      this.spawnFloatingScore(p.x, p.y - 8, 'OUCH!', '#E02838')
      this.pushHud()
    } else if (p.form === 'super') {
      const bottom = p.y + p.h
      p.form = 'small'
      p.h = SMALL_H
      p.w = SMALL_W
      p.y = bottom - p.h
      p.invulnTimer = 1.6
      chiptune.playShrink()
      this.spawnFloatingScore(p.x, p.y - 8, 'OUCH!', '#E02838')
      this.pushHud()
    } else {
      this.triggerDeath()
    }
  }

  private triggerDeath(): void {
    if (this.phase === 'dying') return
    this.phase = 'dying'
    this.clearInputs()
    this.player.starTimer = 0
    this.player.starCombo = 0
    chiptune.setStarMode(false)
    this.player.deadVy = -260
    this.player.deadTimer = 1.5
    chiptune.playDie()
    this.pushHud()
  }

  private stepDying(dt: number): void {
    const p = this.player
    p.deadTimer -= dt
    if (p.deadTimer < 1.28) {
      p.deadVy += 720 * dt
      p.y += p.deadVy * dt
    }
    if (p.deadTimer <= 0) {
      this.lives -= 1
      if (this.lives > 0) {
        this.loadStageAtSpawn('playing', this.checkpointReached)
        chiptune.startBgm()
      } else {
        this.phase = 'gameover'
        this.pushHud()
      }
    }
  }

  // ============================================================================
  // FLAGPOLE & JENSEN HUANG VICTORY ENCOUNTER
  // ============================================================================

  private checkFlagpoleTrigger(): void {
    const poleX = colToX(FLAGPOLE_COL) + 6
    const p = this.player
    if (p.x + p.w >= poleX - 2 && p.x <= poleX + 8) {
      this.phase = 'flag-slide'
      this.clearInputs()
      p.starTimer = 0
      p.starCombo = 0
      chiptune.setStarMode(false)
      p.x = poleX - p.w + 2
      p.vx = 0
      p.vy = 0
      p.facing = 1

      // Classic Mario height-based flagpole bonus!
      const poleTopY = 48
      const poleBottomY = rowToY(GROUND_ROW - 1) - p.h
      const heightRatio = Math.max(0, Math.min(1, 1 - (p.y - poleTopY) / Math.max(1, poleBottomY - poleTopY)))
      if (heightRatio > 0.85) this.flagBonus = 5000
      else if (heightRatio > 0.6) this.flagBonus = 2000
      else if (heightRatio > 0.35) this.flagBonus = 800
      else this.flagBonus = 400

      this.score += this.flagBonus
      this.spawnFloatingScore(poleX + 8, Math.max(36, p.y), `+${this.flagBonus}`, '#76B900')
      chiptune.playFlagpole()
      this.pushHud()
    }
  }

  private stepFlagSlide(dt: number): void {
    const p = this.player
    const slideSpeed = 128
    const targetPlayerY = rowToY(GROUND_ROW - 1) - p.h
    const targetFlagY = rowToY(GROUND_ROW - 1) - 16

    let done = true
    if (p.y < targetPlayerY) {
      p.y = Math.min(targetPlayerY, p.y + slideSpeed * dt)
      done = false
    }
    if (this.flagY < targetFlagY) {
      this.flagY = Math.min(targetFlagY, this.flagY + slideSpeed * dt)
      done = false
    }

    if (done) {
      this.phase = 'walk-to-jensen'
      p.x = colToX(FLAGPOLE_COL) + TILE_SIZE + 2
      p.y = rowToY(GROUND_ROW) - p.h
      p.onGround = true
      p.facing = 1
      this.timeBonus = this.timeLeft * 10
      this.score += this.timeBonus
      chiptune.playVictoryFanfare()
      this.pushHud()
    }
  }

  private stepWalkToJensen(dt: number): void {
    const p = this.player
    const stopX = colToX(JENSEN_COL) - 24

    // Pan camera smoothly to show the full finish plaza with Jensen Huang & NVIDIA Constellation HQ
    const targetCamX = Math.max(0, this.level.cols * TILE_SIZE - this.viewWidth)
    if (this.cameraX < targetCamX) {
      this.cameraX = Math.min(targetCamX, this.cameraX + 130 * dt)
    }

    if (p.x < stopX) {
      p.vx = 64
      p.x = Math.min(stopX, p.x + p.vx * dt)
      p.walkAnimTime += dt * 7
    } else {
      p.vx = 0
      p.walkAnimTime = 0
      this.phase = 'victory-dialogue'
      this.dialogueIndex = 0
      this.dialogueFinished = false
      this.confettiTimer = 0
      this.spawnConfettiBurst(colToX(JENSEN_COL) + 10, rowToY(GROUND_ROW) - 36, 48)
      chiptune.playTalkBlip(true)
      this.pushHud()
    }
  }

  // ============================================================================
  // HELPERS & EFFECTS
  // ============================================================================

  private resolveSimpleVerticalTiles(entity: { x: number; y: number; w: number; h: number; vy: number }): boolean {
    const leftCol = Math.floor((entity.x + 1) / TILE_SIZE)
    const rightCol = Math.floor((entity.x + entity.w - 1) / TILE_SIZE)
    if (entity.vy >= 0) {
      const bottomRow = Math.floor((entity.y + entity.h) / TILE_SIZE)
      for (let c = leftCol; c <= rightCol; c += 1) {
        if (this.isSolidAt(c, bottomRow)) {
          entity.y = bottomRow * TILE_SIZE - entity.h
          entity.vy = 0
          return true
        }
      }
    }
    return false
  }

  private getTile(col: number, row: number): TileKind {
    if (col < 0 || col >= this.level.cols || row < 0 || row >= LEVEL_ROWS) return 'empty'
    return this.level.tiles[row][col]
  }

  private setTile(col: number, row: number, kind: TileKind): void {
    if (col < 0 || col >= this.level.cols || row < 0 || row >= LEVEL_ROWS) return
    this.level.tiles[row][col] = kind
  }

  private isSolidAt(col: number, row: number): boolean {
    if (row < 0) return false
    if (row >= LEVEL_ROWS) return false
    if (col < 0 || col >= this.level.cols) return true
    return isSolidTile(this.level.tiles[row][col])
  }

  private overlaps(
    a: { x: number; y: number; w: number; h: number },
    b: { x: number; y: number; w: number; h: number },
  ): boolean {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
  }

  private addBump(col: number, row: number): void {
    this.bumps.push({ col, row, timer: 0.14 })
  }

  private spawnBrickDebris(x: number, y: number): void {
    const pieces = [
      { vx: -58, vy: -210 },
      { vx: 58, vy: -210 },
      { vx: -42, vy: -145 },
      { vx: 42, vy: -145 },
    ]
    for (const p of pieces) {
      this.debris.push({
        x: x + 6,
        y: y + 6,
        vx: p.vx,
        vy: p.vy,
        life: 0.75,
        color: '#C85620',
      })
    }
  }

  private spawnFloatingScore(x: number, y: number, text: string, color = '#141722'): void {
    this.scores.push({ x, y, text, life: 0.75, color })
  }

  private spawnConfettiBurst(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7
      const speed = 70 + Math.random() * 145
      this.confetti.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        size: Math.random() > 0.5 ? 3 : 2,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        life: 1.4 + Math.random() * 0.9,
        maxLife: 2.3,
      })
    }
  }

  private spawnWaterSplash(x: number, y: number, count: number): void {
    const splashColors = ['#F26522', '#FFFFFF', '#FF8A3D', '#FFFFFF']
    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI * 0.18 - Math.random() * Math.PI * 0.64
      const speed = 55 + Math.random() * 110
      this.confetti.push({
        x: x + (Math.random() - 0.5) * 10,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        size: Math.random() > 0.45 ? 3 : 2,
        color: splashColors[i % splashColors.length],
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
      })
    }
  }

  private spawnBerrySplash(
    x: number,
    y: number,
    count: number,
    colors: string[] = ['#3B46C4', '#8FA0FF', '#6238B8', '#1E2373'],
  ): void {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / Math.max(1, count) + (Math.random() - 0.5) * 0.4
      const speed = 42 + Math.random() * 78
      this.confetti.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        size: Math.random() > 0.5 ? 3 : 2,
        color: colors[i % colors.length],
        life: 0.36 + Math.random() * 0.25,
        maxLife: 0.65,
      })
    }
  }

  private updateEffects(dt: number): void {
    for (const b of this.bumps) {
      b.timer -= dt
    }
    this.bumps = this.bumps.filter((b) => b.timer > 0)

    for (const c of this.popCoins) {
      c.y += c.vy * dt
      c.vy += 640 * dt
      c.life -= dt
    }
    this.popCoins = this.popCoins.filter((c) => c.life > 0)

    for (const d of this.debris) {
      d.x += d.vx * dt
      d.y += d.vy * dt
      d.vy += 760 * dt
      d.life -= dt
    }
    this.debris = this.debris.filter((d) => d.life > 0)

    for (const s of this.scores) {
      s.y -= 28 * dt
      s.life -= dt
    }
    this.scores = this.scores.filter((s) => s.life > 0)

    for (const cf of this.confetti) {
      cf.x += cf.vx * dt
      cf.y += cf.vy * dt
      cf.vx *= 0.985
      cf.vy += 220 * dt
      cf.life -= dt
    }
    this.confetti = this.confetti.filter((cf) => cf.life > 0)
  }

  // ============================================================================
  // RENDERING (PIXEL TAIPEI CITYSCAPE + LANDMARKS + NVIDIA CONSTELLATION HQ)
  // ============================================================================

  private render(): void {
    const ctx = this.ctx
    const camX = Math.round(this.cameraX)

    // Pixel Taipei sky, Yangmingshan hills, urban skyline & iconic Taipei landmarks
    drawTaipeiCityBackdrop(ctx, this.backdrop, camX, rowToY(GROUND_ROW), this.animClock, this.viewWidth)

    ctx.save()
    ctx.translate(-camX, 0)

    // 1. Flagpole & Pixel NVIDIA Constellation HQ (behind player/Jensen)
    this.drawFlagpole(ctx)
    this.drawNvidiaHQ(ctx)

    // 2. Visible tiles
    const startCol = Math.max(0, Math.floor(camX / TILE_SIZE) - 1)
    const endCol = Math.min(this.level.cols - 1, Math.ceil((camX + this.viewWidth) / TILE_SIZE) + 1)
    const qFrame = Math.floor(this.animClock * 4.5) % 2 === 0

    for (let r = 0; r < LEVEL_ROWS; r += 1) {
      for (let c = startCol; c <= endCol; c += 1) {
        const tile = this.level.tiles[r][c]
        if (tile === 'empty') continue
        const sprite = this.getTileSprite(tile, qFrame)
        if (!sprite) continue

        let bumpOffset = 0
        for (const b of this.bumps) {
          if (b.col === c && b.row === r) {
            bumpOffset = -Math.sin((b.timer / 0.14) * Math.PI) * 5
          }
        }
        const drawTileX = c * TILE_SIZE
        const drawTileY = Math.round(r * TILE_SIZE + bumpOffset)
        ctx.drawImage(sprite, drawTileX, drawTileY)

        // Subtle periodic secret sparkle on the hidden Starman brick (col 101)
        if (tile === 'brick-star' && Math.floor(this.animClock * 4) % 5 === 0) {
          ctx.fillStyle = '#FFFFFF'
          ctx.fillRect(drawTileX + 2, drawTileY + 2, 2, 2)
          ctx.fillStyle = '#2478FF'
          ctx.fillRect(drawTileX + 4, drawTileY + 2, 1, 1)
          ctx.fillRect(drawTileX + 2, drawTileY + 4, 1, 1)
        }
      }
    }

    // 2.5 Animated orange-and-white striped pit water (沈伯洋飄帶配色)
    this.drawPitWater(ctx, camX)

    // 3. Checkpoint sign (ceremonial ribbon-cutting in front of Taipei Dome)
    this.drawCheckpointPost(ctx)

    // 4. Items (Eyed Milk Carton, Swaying Grass, Invincibility KMT Emblem Star & Popping Coins)
    const starIdx = Math.floor(this.animClock * 12) % this.sprites.items.stars.length
    const flowerIdx = Math.floor(this.animClock * 5) % this.sprites.items.flowers.length
    for (const item of this.items) {
      const sprite =
        item.kind === 'star'
          ? this.sprites.items.stars[starIdx]
          : item.kind === 'flower'
            ? this.sprites.items.flowers[flowerIdx]
            : this.sprites.items.mushroom
      ctx.drawImage(sprite, Math.round(item.x - 1), Math.round(item.y - 1))
    }

    const coinIdx = Math.floor(this.animClock * 14) % this.sprites.items.coins.length
    for (const c of this.popCoins) {
      ctx.drawImage(this.sprites.items.coins[coinIdx], Math.round(c.x), Math.round(c.y))
    }

    // 5. Pixel Jensen Huang waiting in front of NVIDIA HQ!
    this.drawJensenHuang(ctx)

    // 6. Enemies
    this.drawEnemies(ctx)

    // 7. Player (Pixel Chiang Wan-an)
    this.drawPlayer(ctx)

    // 7.5 Bouncing Blueberry Projectiles (藍莓子彈)
    for (const proj of this.projectiles) {
      const bIdx = Math.floor(proj.animTime) % this.sprites.items.blueberries.length
      ctx.drawImage(this.sprites.items.blueberries[bIdx], Math.round(proj.x), Math.round(proj.y))
    }

    // 8. Brick debris, floating scores, victory pixel confetti
    for (const d of this.debris) {
      ctx.fillStyle = '#141722'
      ctx.fillRect(Math.round(d.x - 1), Math.round(d.y - 1), 6, 6)
      ctx.fillStyle = d.color
      ctx.fillRect(Math.round(d.x), Math.round(d.y), 4, 4)
    }

    for (const cf of this.confetti) {
      ctx.fillStyle = cf.color
      ctx.fillRect(Math.round(cf.x), Math.round(cf.y), cf.size, cf.size)
    }

    ctx.textAlign = 'center'
    for (const s of this.scores) {
      const hasCjk = /[^\x20-\x7E]/.test(s.text)
      ctx.font = hasCjk
        ? '900 8px "Noto Sans TC", sans-serif'
        : 'bold 7px "Press Start 2P", monospace'
      ctx.fillStyle = '#141722'
      ctx.fillText(s.text, Math.round(s.x + 7), Math.round(s.y + 1))
      ctx.fillText(s.text, Math.round(s.x + 5), Math.round(s.y + 1))
      ctx.fillStyle = s.color === '#141722' ? '#FFFFFF' : (s.color ?? '#FFFFFF')
      ctx.fillText(s.text, Math.round(s.x + 6), Math.round(s.y))
    }

    ctx.restore()

    // 9. Classic NES-style Top HUD (crisp drop-shadowed pixel text over blue sky!)
    this.drawHud(ctx)
  }

  private getTileSprite(tile: TileKind, qFrame: boolean): HTMLCanvasElement | null {
    const t = this.sprites.tiles
    switch (tile) {
      case 'ground':
        return t.ground
      case 'brick':
      case 'brick-star':
        return t.brick
      case 'question-coin':
      case 'question-powerup':
      case 'question-multicoin':
        return qFrame ? t.question0 : t.question1
      case 'used':
        return t.used
      case 'hard':
        return t.hard
      case 'pipe-tl':
        return t.pipeTL
      case 'pipe-tr':
        return t.pipeTR
      case 'pipe-bl':
        return t.pipeBL
      case 'pipe-br':
        return t.pipeBR
      default:
        return null
    }
  }

  /**
   * Animated 8-bit orange-and-white striped pit water (參考沈伯洋飄帶橘白配色),
   * backed by a recessed concrete canal embankment wall flush with groundY so
   * there is zero sky gap between the city backdrop and the water surface.
   */
  private drawPitWater(ctx: CanvasRenderingContext2D, camX: number): void {
    const groundY = rowToY(GROUND_ROW)
    const waterTop = groundY + 5
    const waterBottom = VIEW_HEIGHT
    const scroll = this.animClock * 16

    for (const [startCol, endCol] of LEVEL_PITS) {
      const pitX = startCol * TILE_SIZE
      const pitW = (endCol - startCol + 1) * TILE_SIZE
      if (pitX + pitW < camX - 8 || pitX > camX + this.viewWidth + 8) continue

      // 1. Recessed 8-bit stone/concrete canal embankment backing (fills groundY..waterTop+3 seamlessly)
      const wallH = waterTop - groundY + 3
      ctx.fillStyle = '#5B6678'
      ctx.fillRect(pitX, groundY, pitW, wallH)
      // Crisp top coping border & concrete curb highlight flush with street/backdrop bottom
      ctx.fillStyle = '#1C1410'
      ctx.fillRect(pitX, groundY, pitW, 1)
      ctx.fillStyle = '#97A4B8'
      ctx.fillRect(pitX, groundY + 1, pitW, 1)
      // Subtle lower shaded stone course & mortar seams every 8px
      ctx.fillStyle = '#424B5A'
      ctx.fillRect(pitX, groundY + 4, pitW, wallH - 4)
      for (let bx = 0; bx < pitW; bx += 8) {
        ctx.fillStyle = '#2E3542'
        ctx.fillRect(pitX + bx, groundY + 1, 1, wallH - 1)
      }

      // 2. Flowing alternating orange (#F26522 / #FF8A3D) and white (#FFFFFF) ribbon water
      for (let dx = 0; dx < pitW; dx += 2) {
        const wx = pitX + dx
        const wave = Math.round(Math.sin(this.animClock * 5.2 + dx * 0.34) * 1.35)
        const crestY = waterTop + wave

        // Crisp 8-bit dark wave crest outline
        ctx.fillStyle = '#8C2D08'
        ctx.fillRect(wx, crestY - 1, 2, 1)

        for (let py = crestY; py < waterBottom; py += 2) {
          const depth = py - crestY
          const stripeIdx = Math.floor((dx * 0.65 + depth * 1.15 - scroll) / 5.5)
          const isOrange = ((stripeIdx % 2) + 2) % 2 === 0

          if (depth < 2) {
            ctx.fillStyle = isOrange ? '#FF8A3D' : '#FFFFFF'
          } else if (depth > 16) {
            ctx.fillStyle = isOrange ? '#C94810' : '#DCE6F0'
          } else {
            ctx.fillStyle = isOrange ? '#F26522' : '#FFFFFF'
          }
          ctx.fillRect(wx, py, 2, Math.min(2, waterBottom - py))
        }
      }
    }
  }

  private drawCheckpointPost(ctx: CanvasRenderingContext2D): void {
    const centerX = colToX(CHECKPOINT_COL) + 6
    const leftX = centerX - 18
    const rightX = centerX + 18
    const baseY = rowToY(GROUND_ROW)
    const ballY = baseY - 24

    // Helper: golden ceremonial stanchion stand
    const drawStand = (sx: number) => {
      // Weighted base pedestal
      ctx.fillStyle = '#141722'
      ctx.fillRect(sx - 5, baseY - 4, 10, 4)
      ctx.fillStyle = '#F7B500'
      ctx.fillRect(sx - 4, baseY - 3, 8, 2)
      ctx.fillStyle = '#FFE866'
      ctx.fillRect(sx - 3, baseY - 3, 4, 1)
      // Golden vertical pole
      ctx.fillStyle = '#141722'
      ctx.fillRect(sx - 2, ballY, 4, baseY - ballY - 3)
      ctx.fillStyle = '#F7B500'
      ctx.fillRect(sx - 1, ballY, 2, baseY - ballY - 3)
      ctx.fillStyle = '#FFE866'
      ctx.fillRect(sx - 1, ballY, 1, baseY - ballY - 3)
    }

    // Helper: 8-bit red-and-gold ceremonial rosette pom-pom ball (剪綵彩球)
    const drawPomPom = (bx: number, by: number) => {
      // Dark outline cross/octagon
      ctx.fillStyle = '#141722'
      ctx.fillRect(bx - 5, by - 3, 10, 6)
      ctx.fillRect(bx - 3, by - 5, 6, 10)
      ctx.fillRect(bx - 4, by - 4, 8, 8)
      // Crimson rosette body
      ctx.fillStyle = '#E02838'
      ctx.fillRect(bx - 4, by - 2, 8, 4)
      ctx.fillRect(bx - 2, by - 4, 4, 8)
      ctx.fillRect(bx - 3, by - 3, 6, 6)
      // Dark bottom petal shading
      ctx.fillStyle = '#9E1422'
      ctx.fillRect(bx - 3, by + 2, 6, 1)
      ctx.fillRect(bx - 2, by + 3, 4, 1)
      // Bright top-left petal sheen
      ctx.fillStyle = '#FF6B78'
      ctx.fillRect(bx - 3, by - 3, 3, 2)
      ctx.fillRect(bx - 2, by - 4, 2, 1)
      // Golden center knot
      ctx.fillStyle = '#F8C444'
      ctx.fillRect(bx - 1, by - 1, 2, 2)
    }

    drawStand(leftX)
    drawStand(rightX)

    // Red connecting ribbon (intact before passing; splits & swings down on cut!)
    if (!this.checkpointReached) {
      const span = rightX - leftX - 8
      for (let i = 0; i <= span; i += 1) {
        const t = i / span
        const sag = Math.round(Math.sin(t * Math.PI) * 3)
        const rx = leftX + 4 + i
        const ry = ballY + sag
        ctx.fillStyle = '#141722'
        ctx.fillRect(rx, ry - 1, 1, 4)
        ctx.fillStyle = '#E02838'
        ctx.fillRect(rx, ry, 1, 2)
        if (i % 4 === 0) {
          ctx.fillStyle = '#FF7884'
          ctx.fillRect(rx, ry, 1, 1)
        }
      }
    } else {
      // Ribbon has been cut! Two halves swing downward and flutter gently
      const dropProgress = Math.min(1, Math.max(0, this.ribbonCutTime / 0.32))
      const halfLen = 14
      const sway = Math.sin(this.animClock * 7) * 2 * dropProgress

      // Left severed ribbon half swinging down from left pom-pom
      for (let i = 1; i <= halfLen; i += 1) {
        const frac = i / halfLen
        const angle = dropProgress * (Math.PI * 0.44) + sway * 0.04 * frac
        const rx = Math.round(leftX + 3 + Math.cos(angle) * i)
        const ry = Math.round(ballY + 1 + Math.sin(angle) * i)
        ctx.fillStyle = '#141722'
        ctx.fillRect(rx - 1, ry - 1, 3, 3)
        ctx.fillStyle = i % 4 === 0 ? '#FF7884' : '#E02838'
        ctx.fillRect(rx, ry, 2, 2)
      }

      // Right severed ribbon half swinging down from right pom-pom
      for (let i = 1; i <= halfLen; i += 1) {
        const frac = i / halfLen
        const angle = Math.PI - dropProgress * (Math.PI * 0.44) + sway * 0.04 * frac
        const rx = Math.round(rightX - 3 + Math.cos(angle) * i)
        const ry = Math.round(ballY + 1 + Math.sin(angle) * i)
        ctx.fillStyle = '#141722'
        ctx.fillRect(rx - 1, ry - 1, 3, 3)
        ctx.fillStyle = i % 4 === 0 ? '#FF7884' : '#E02838'
        ctx.fillRect(rx, ry, 2, 2)
      }

      // Brief golden pixel scissors & starburst flash right at the cut point (0..0.5s)!
      if (this.ribbonCutTime >= 0 && this.ribbonCutTime < 0.5) {
        const flashPhase = this.ribbonCutTime / 0.5
        const fy = Math.round(ballY - 2 - flashPhase * 6)

        // Crisp white/gold snip starburst rays
        if (this.ribbonCutTime < 0.24) {
          ctx.fillStyle = '#FFFFFF'
          ctx.fillRect(centerX - 1, fy - 7, 2, 14)
          ctx.fillRect(centerX - 7, fy - 1, 14, 2)
          ctx.fillStyle = '#FFE259'
          ctx.fillRect(centerX - 4, fy - 4, 2, 2)
          ctx.fillRect(centerX + 2, fy - 4, 2, 2)
          ctx.fillRect(centerX - 4, fy + 2, 2, 2)
          ctx.fillRect(centerX + 2, fy + 2, 2, 2)
        }

        // 8-bit golden ceremonial scissors snapping shut!
        const openSpread = this.ribbonCutTime < 0.14 ? 3 : 1
        ctx.fillStyle = '#141722'
        ctx.fillRect(centerX - 5, fy - openSpread - 1, 10, 2)
        ctx.fillRect(centerX - 5, fy + openSpread - 1, 10, 2)
        ctx.fillStyle = '#FFE259'
        ctx.fillRect(centerX - 4, fy - openSpread, 8, 1)
        ctx.fillRect(centerX - 4, fy + openSpread, 8, 1)
        // Golden scissor handles (rings)
        ctx.fillStyle = '#F7B500'
        ctx.fillRect(centerX + 3, fy - openSpread - 2, 3, 3)
        ctx.fillRect(centerX + 3, fy + openSpread - 1, 3, 3)
        ctx.fillStyle = '#141722'
        ctx.fillRect(centerX + 4, fy - openSpread - 1, 1, 1)
        ctx.fillRect(centerX + 4, fy + openSpread, 1, 1)
      }
    }

    // Draw the two pom-pom balls on top of the ribbon ends so they look tied cleanly!
    drawPomPom(leftX, ballY)
    drawPomPom(rightX, ballY)
  }

  private drawFlagpole(ctx: CanvasRenderingContext2D): void {
    const poleX = colToX(FLAGPOLE_COL) + 6
    const topY = 48
    const bottomY = rowToY(GROUND_ROW - 1)

    // Crisp outlined pole
    ctx.fillStyle = '#141722'
    ctx.fillRect(poleX - 1, topY, 6, bottomY - topY)
    ctx.fillStyle = '#24B44B'
    ctx.fillRect(poleX, topY, 4, bottomY - topY)
    ctx.fillStyle = '#7CF05A'
    ctx.fillRect(poleX + 1, topY, 1, bottomY - topY)

    // Golden finial orb on top
    ctx.fillStyle = '#141722'
    ctx.fillRect(poleX - 3, topY - 8, 10, 10)
    ctx.fillStyle = '#F7B500'
    ctx.fillRect(poleX - 2, topY - 7, 8, 8)
    ctx.fillStyle = '#FFE866'
    ctx.fillRect(poleX - 1, topY - 6, 3, 3)

    // Flag pennant (cobalt + crimson + white star accent)
    const fy = Math.round(this.flagY)
    ctx.fillStyle = '#141722'
    ctx.fillRect(poleX - 18, fy - 1, 18, 14)
    ctx.fillStyle = '#E02838'
    ctx.fillRect(poleX - 17, fy, 16, 12)
    ctx.fillStyle = '#0052B4'
    ctx.fillRect(poleX - 17, fy, 8, 6)
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(poleX - 14, fy + 2, 2, 2)
  }

  private drawNvidiaHQ(ctx: CanvasRenderingContext2D): void {
    const sprite = this.backdrop.nvidiaHQ
    const hx = colToX(CASTLE_COL)
    const hy = rowToY(GROUND_ROW) - sprite.height
    ctx.drawImage(sprite, hx, hy)

    // Animated neon green AI shimmer on the NVIDIA logo during victory celebration!
    if (this.phase === 'victory-dialogue' || this.phase === 'walk-to-jensen') {
      const pulse = Math.floor(this.animClock * 8) % 2 === 0
      ctx.fillStyle = pulse ? '#B8FF2C' : '#76B900'
      ctx.fillRect(hx + 64, hy + 19, 2, 2)
      ctx.fillRect(hx + 106, hy + 19, 2, 2)
      ctx.fillRect(hx + 85, hy + 13, 2, 2)
    }
  }

  private drawJensenHuang(ctx: CanvasRenderingContext2D): void {
    const jx = colToX(JENSEN_COL)
    const celebrating = this.phase === 'victory-dialogue'
    const bob = celebrating ? Math.round(Math.sin(this.animClock * 8) * 1.5) : 0
    const sprite = celebrating ? this.sprites.jensen.celebrateLeft : this.sprites.jensen.idleLeft
    const jy = rowToY(GROUND_ROW) - sprite.height + bob

    ctx.drawImage(sprite, jx, jy)

    // Sparkling green pixel aura around his held GPU when celebrating!
    if (celebrating) {
      const sparklePhase = Math.floor(this.animClock * 10) % 2
      ctx.fillStyle = sparklePhase === 0 ? '#76B900' : '#B8FF2C'
      ctx.fillRect(jx - 3, jy + 1, 2, 2)
      ctx.fillRect(jx + 6, jy - 3, 2, 2)
      ctx.fillRect(jx - 5, jy + 7, 2, 2)
    }

    // Crisp tiny name tag floating above Jensen when player approaches finish plaza
    if (this.cameraX > colToX(FLAGPOLE_COL) - 180) {
      ctx.font = 'bold 6px "Press Start 2P", monospace'
      ctx.textAlign = 'center'
      ctx.fillStyle = '#141722'
      ctx.fillText('JENSEN', jx + sprite.width / 2 + 1, jy - 5)
      ctx.fillStyle = '#B8FF2C'
      ctx.fillText('JENSEN', jx + sprite.width / 2, jy - 6)
    }
  }

  private drawEnemies(ctx: CanvasRenderingContext2D): void {
    const eSprites = this.sprites.enemies
    const drawFlipped = (frame: HTMLCanvasElement, ex: number, ey: number) => {
      ctx.save()
      ctx.translate(ex + frame.width / 2, ey + frame.height / 2)
      ctx.scale(1, -1)
      ctx.drawImage(frame, -frame.width / 2, -frame.height / 2)
      ctx.restore()
    }

    for (const enemy of this.enemies) {
      if (!enemy.active && enemy.alive) continue
      const ex = Math.round(enemy.x - 1)
      const ey = Math.round(enemy.y - 1)

      if (enemy.kind === 'goomba') {
        if (!enemy.alive) {
          if (enemy.vy !== 0) {
            drawFlipped(eSprites.goomba1, ex, ey)
          } else {
            ctx.drawImage(eSprites.goombaSquish, ex, ey)
          }
        } else {
          const frame = Math.floor(enemy.animTime) % 2 === 0 ? eSprites.goomba1 : eSprites.goomba2
          ctx.drawImage(frame, ex, ey)
        }
      } else if (enemy.kind === 'bluebird') {
        const flap = Math.floor(enemy.animTime * 1.4) % 2 === 0
        const frame =
          enemy.facing >= 0
            ? flap
              ? eSprites.bluebird1R
              : eSprites.bluebird2R
            : flap
              ? eSprites.bluebird1L
              : eSprites.bluebird2L
        if (!enemy.alive) {
          drawFlipped(frame, ex, ey)
        } else {
          ctx.drawImage(frame, ex, ey - 2)
        }
      } else {
        if (!enemy.alive && enemy.vy !== 0) {
          drawFlipped(eSprites.koopa1L, ex, ey)
        } else if (enemy.shellMode !== 'walking') {
          ctx.drawImage(eSprites.koopaShell, ex, ey)
        } else {
          const step = Math.floor(enemy.animTime) % 2 === 0
          const frame =
            enemy.facing >= 0
              ? step
                ? eSprites.koopa1R
                : eSprites.koopa2R
              : step
                ? eSprites.koopa1L
                : eSprites.koopa2L
          ctx.drawImage(frame, ex, ey)
        }
      }
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D): void {
    const p = this.player

    // Blink during post-hit invulnerability (skipped when Starman active)
    if (p.starTimer <= 0 && p.invulnTimer > 0 && Math.floor(this.animClock * 18) % 2 === 0) {
      return
    }

    let sprite: HTMLCanvasElement
    if (this.phase === 'dying') {
      sprite = this.sprites.wananSmall.hurt
    } else if (p.form === 'fire') {
      const s = this.sprites.wananFire
      const right = p.facing >= 0
      if (p.shootTimer > 0) {
        sprite = right ? s.shootR : s.shootL
      } else if (!p.onGround || this.phase === 'flag-slide') {
        sprite = right ? s.jumpR : s.jumpL
      } else if (Math.abs(p.vx) > 8) {
        const walking = Math.floor(p.walkAnimTime) % 2 === 0
        sprite = right ? (walking ? s.walk1R : s.idleR) : walking ? s.walk1L : s.idleL
      } else {
        sprite = right ? s.idleR : s.idleL
      }
    } else if (p.form === 'super') {
      const s = this.sprites.wananSuper
      const right = p.facing >= 0
      if (!p.onGround || this.phase === 'flag-slide') {
        sprite = right ? s.jumpR : s.jumpL
      } else if (Math.abs(p.vx) > 8) {
        const walking = Math.floor(p.walkAnimTime) % 2 === 0
        sprite = right ? (walking ? s.walk1R : s.idleR) : walking ? s.walk1L : s.idleL
      } else {
        sprite = right ? s.idleR : s.idleL
      }
    } else {
      const s = this.sprites.wananSmall
      const right = p.facing >= 0
      if (!p.onGround || this.phase === 'flag-slide') {
        sprite = right ? s.jumpR : s.jumpL
      } else if (p.skidding) {
        sprite = right ? s.skidR : s.skidL
      } else if (Math.abs(p.vx) > 8) {
        const idx = Math.floor(p.walkAnimTime) % 3
        if (idx === 0) sprite = right ? s.walk1R : s.walk1L
        else if (idx === 1) sprite = right ? s.walk2R : s.walk2L
        else sprite = right ? s.idleR : s.idleL
      } else {
        sprite = right ? s.idleR : s.idleL
      }
    }

    const drawX = Math.round(p.x - (sprite.width - p.w) / 2)
    const drawY = Math.round(p.y + p.h - sprite.height)

    // Starman invincibility aura & radiant orbiting sparkles (blue / white / gold / aqua)
    if (p.starTimer > 0 && this.phase !== 'dying') {
      const rate = p.starTimer > 2.5 ? 20 : 9
      const palette = ['#2478FF', '#FFFFFF', '#FFE259', '#62EAD8']
      const phase = Math.floor(this.animClock * rate) % palette.length
      const auraColor = palette[phase]

      // Pulsing pixel halo behind Wan-an
      ctx.save()
      ctx.globalAlpha = 0.45
      ctx.fillStyle = auraColor
      ctx.fillRect(drawX - 1, drawY + 1, sprite.width + 2, sprite.height - 2)
      ctx.fillRect(drawX + 1, drawY - 1, sprite.width - 2, sprite.height + 2)
      ctx.restore()

      ctx.drawImage(sprite, drawX, drawY)

      // Four crisp orbiting pixel sparkles
      const cx = drawX + sprite.width / 2
      const cy = drawY + sprite.height / 2
      for (let i = 0; i < 4; i += 1) {
        const ang = this.animClock * 9 + (i * Math.PI) / 2
        const sx = Math.round(cx + Math.cos(ang) * 10)
        const sy = Math.round(cy + Math.sin(ang) * (sprite.height * 0.48))
        ctx.fillStyle = palette[(phase + i) % palette.length]
        ctx.fillRect(sx - 1, sy, 3, 1)
        ctx.fillRect(sx, sy - 1, 1, 3)
      }
      return
    }

    ctx.drawImage(sprite, drawX, drawY)
  }

  private drawHud(ctx: CanvasRenderingContext2D): void {
    ctx.font = '7px "Press Start 2P", monospace'
    const w = this.viewWidth

    const drawShadowText = (text: string, x: number, y: number, color: string, align: CanvasTextAlign) => {
      ctx.textAlign = align
      ctx.fillStyle = '#141722'
      ctx.fillText(text, Math.round(x) + 1, y + 1)
      ctx.fillStyle = color
      ctx.fillText(text, Math.round(x), y)
    }

    drawShadowText('WAN-AN', 14, 14, '#FFFFFF', 'left')
    drawShadowText(String(this.score).padStart(6, '0'), 14, 24, '#FFFFFF', 'left')

    drawShadowText('COINS', w * 0.34, 14, '#FFFFFF', 'center')
    drawShadowText(`x${String(this.coins).padStart(2, '0')}`, w * 0.34, 24, '#FFE259', 'center')

    drawShadowText('TAIPEI', w * 0.56, 14, '#FFFFFF', 'center')
    drawShadowText('1-1', w * 0.56, 24, '#FFFFFF', 'center')

    drawShadowText('LIVES', w * 0.76, 14, '#FFFFFF', 'center')
    drawShadowText(`♥${this.lives}`, w * 0.76, 24, '#FF6B78', 'center')

    drawShadowText('TIME', w - 14, 14, '#FFFFFF', 'right')
    drawShadowText(String(this.timeLeft).padStart(3, '0'), w - 14, 24, '#FFFFFF', 'right')
  }
}
