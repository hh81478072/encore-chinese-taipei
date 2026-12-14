export const TILE_SIZE = 16
export const VIEW_WIDTH = 400
export const VIEW_HEIGHT = 240
export const LEVEL_ROWS = 15

export type TileKind =
  | 'empty'
  | 'ground'
  | 'brick'
  | 'brick-star'
  | 'question-coin'
  | 'question-powerup'
  | 'question-multicoin'
  | 'used'
  | 'hard'
  | 'pipe-tl'
  | 'pipe-tr'
  | 'pipe-bl'
  | 'pipe-br'

export type GamePhase =
  | 'title'
  | 'playing'
  | 'paused'
  | 'dying'
  | 'flag-slide'
  | 'walk-to-jensen'
  | 'victory-dialogue'
  | 'gameover'

export type PlayerForm = 'small' | 'super' | 'fire'

export interface PlayerState {
  x: number
  y: number
  vx: number
  vy: number
  w: number
  h: number
  facing: 1 | -1
  onGround: boolean
  form: PlayerForm
  invulnTimer: number
  starTimer: number
  starCombo: number
  shootTimer: number
  coyoteTimer: number
  jumpBufferTimer: number
  jumpHeld: boolean
  walkAnimTime: number
  skidding: boolean
  deadVy: number
  deadTimer: number
}

export type EnemyKind = 'goomba' | 'koopa' | 'bluebird'

export interface EnemyState {
  id: number
  kind: EnemyKind
  x: number
  y: number
  baseY: number
  vx: number
  vy: number
  w: number
  h: number
  facing: 1 | -1
  active: boolean
  alive: boolean
  squishTimer: number
  shellMode: 'walking' | 'shell-idle' | 'shell-sliding'
  animTime: number
  hopTimer: number
  comboCount: number
}

export interface PowerUpItem {
  id: number
  kind: 'mushroom' | 'flower' | 'star'
  x: number
  y: number
  vx: number
  vy: number
  w: number
  h: number
  emergeStartY: number
  emerging: boolean
  collected: boolean
}

export interface Projectile {
  id: number
  x: number
  y: number
  vx: number
  vy: number
  w: number
  h: number
  life: number
  animTime: number
}

export interface PopCoin {
  x: number
  y: number
  vy: number
  life: number
}

export interface BrickDebris {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  color: string
}

export interface FloatingScore {
  x: number
  y: number
  text: string
  life: number
  color?: string
}

export interface ConfettiPixel {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  life: number
  maxLife: number
}

export interface BlockBump {
  col: number
  row: number
  timer: number
}

export interface InputState {
  left: boolean
  right: boolean
  jump: boolean
  jumpJustPressed: boolean
  sprint: boolean
  fireJustPressed: boolean
}

export interface GameHudSnapshot {
  phase: GamePhase
  score: number
  coins: number
  lives: number
  timeLeft: number
  playerForm: PlayerForm
  dialogueIndex: number
  dialogueFinished: boolean
  flagBonus: number
  timeBonus: number
  checkpointReached: boolean
  muted: boolean
}

export interface VictoryDialogueLine {
  speaker: 'jensen' | 'wanan'
  name: string
  text: string
}
