import { LEVEL_ROWS, TILE_SIZE } from './types'
import type { EnemyKind, TileKind, VictoryDialogueLine } from './types'

export const LEVEL_COLS = 222
export const GROUND_ROW = 13 // rows 13 & 14 are ground
export const CHECKPOINT_COL = 73
export const FLAGPOLE_COL = 198
export const JENSEN_COL = 204
export const CASTLE_COL = 207

export interface EnemySpawn {
  kind: EnemyKind
  col: number
  row: number
}

export interface LevelData {
  cols: number
  rows: number
  tiles: TileKind[][]
  multiCoinCounts: Map<string, number>
  enemySpawns: EnemySpawn[]
}

export const VICTORY_DIALOGUE: VictoryDialogueLine[] = [
  {
    speaker: 'jensen',
    name: '像素黃仁勳',
    text: '萬安！歡迎從台北市政府一路衝到輝達台灣總部！這段跳躍算力簡直是次世代等級！',
  },
  {
    speaker: 'wanan',
    name: '像素蔣萬安',
    text: '仁勳兄久等了！沿路跑過 101、大巨蛋剪綵、國父紀念館、中正紀念堂跟總統府，就是為了來輝達總部跟你擊掌！',
  },
  {
    speaker: 'jensen',
    name: '像素黃仁勳',
    text: 'The more you jump, the more you save! 這顆特製像素 GPU 送給你，台北安可一起衝！',
  },
]

export function tileKey(col: number, row: number): string {
  return `${col},${row}`
}

export function isSolidTile(tile: TileKind): boolean {
  return tile !== 'empty'
}

/**
 * Constructs a faithful single-stage tribute to Super Mario Bros. World 1-1:
 * - Opening ?/brick cluster & high ? block
 * - Four escalating green pipes
 * - First pit + elevated brick runway + second pit
 * - Triangle ? blocks, Koopa shell bowling section, dual stone pyramids
 * - Gap pyramid + final stretch + iconic 8-step grand staircase
 * - Flagpole leading directly to Pixel Jensen Huang at the finish plaza!
 */
export const LEVEL_PITS: ReadonlyArray<readonly [number, number]> = [
  [69, 70], // Pit 1 (2 tiles)
  [86, 88], // Pit 2 (3 tiles)
  [153, 154], // Pit 3 (2 tiles)
]

export function buildLevel11(): LevelData {
  const tiles: TileKind[][] = Array.from({ length: LEVEL_ROWS }, () =>
    Array.from({ length: LEVEL_COLS }, () => 'empty' as TileKind),
  )
  const multiCoinCounts = new Map<string, number>()

  const setTile = (col: number, row: number, kind: TileKind) => {
    if (col < 0 || col >= LEVEL_COLS || row < 0 || row >= LEVEL_ROWS) return
    tiles[row][col] = kind
  }

  // 1. Ground across entire stage except the 3 iconic World 1-1 pits (filled with orange-white water!)
  const isPit = (col: number) => LEVEL_PITS.some(([start, end]) => col >= start && col <= end)

  for (let c = 0; c < LEVEL_COLS; c += 1) {
    if (!isPit(c)) {
      setTile(c, 13, 'ground')
      setTile(c, 14, 'ground')
    }
  }

  // Helper: place classic 2-tile-wide green pipe rising `height` tiles above ground
  const addPipe = (leftCol: number, height: number) => {
    const topRow = GROUND_ROW - height
    setTile(leftCol, topRow, 'pipe-tl')
    setTile(leftCol + 1, topRow, 'pipe-tr')
    for (let r = topRow + 1; r < GROUND_ROW; r += 1) {
      setTile(leftCol, r, 'pipe-bl')
      setTile(leftCol + 1, r, 'pipe-br')
    }
  }

  // Helper: ascending or descending staircase of hard blocks
  const addStairsUp = (startCol: number, height: number, extraTopCol = false) => {
    for (let step = 0; step < height; step += 1) {
      const col = startCol + step
      for (let h = 0; h <= step; h += 1) {
        setTile(col, GROUND_ROW - 1 - h, 'hard')
      }
    }
    if (extraTopCol) {
      const col = startCol + height
      for (let h = 0; h < height; h += 1) {
        setTile(col, GROUND_ROW - 1 - h, 'hard')
      }
    }
  }

  const addStairsDown = (startCol: number, height: number) => {
    for (let step = 0; step < height; step += 1) {
      const col = startCol + step
      const hCount = height - step
      for (let h = 0; h < hCount; h += 1) {
        setTile(col, GROUND_ROW - 1 - h, 'hard')
      }
    }
  }

  // 2. Section 1 — Iconic opening ? & Brick cluster (cols 16–24)
  setTile(16, 9, 'question-coin')
  setTile(20, 9, 'brick')
  setTile(21, 9, 'question-powerup') // First Super Mushroom!
  setTile(22, 9, 'brick')
  setTile(23, 9, 'question-coin')
  setTile(24, 9, 'brick')
  setTile(22, 5, 'question-coin') // High secret-feeling coin block

  // 3. Section 2 — Four classic pipes (cols 28, 38, 46, 57)
  addPipe(28, 2)
  addPipe(38, 3)
  addPipe(46, 4)
  addPipe(57, 4)

  // Bonus coin block floating after the 4th pipe
  setTile(64, 8, 'question-coin')

  // 4. Section 3 — After Pit 1: Brick-?-Brick + High Brick Runway over Pit 2
  setTile(77, 9, 'brick')
  setTile(78, 9, 'question-powerup') // Second Super Mushroom!
  setTile(79, 9, 'brick')

  for (let c = 80; c <= 87; c += 1) {
    setTile(c, 5, 'brick')
  }

  // High strip after Pit 2
  setTile(91, 5, 'brick')
  setTile(92, 5, 'brick')
  setTile(93, 5, 'brick')
  setTile(94, 5, 'question-coin')
  setTile(94, 9, 'question-multicoin')
  multiCoinCounts.set(tileKey(94, 9), 5)

  // Midpoint bricks (cols 100–101) — Col 101 is the iconic SMB 1-1 Starman brick!
  setTile(100, 9, 'brick')
  setTile(101, 9, 'brick-star')

  // 5. Section 4 — Triangle ? blocks & high bridges (cols 106–131)
  setTile(106, 9, 'question-coin')
  setTile(109, 9, 'question-coin')
  setTile(112, 9, 'question-coin')
  setTile(109, 5, 'question-powerup') // Third Super Mushroom!

  setTile(118, 9, 'brick')
  setTile(121, 5, 'brick')
  setTile(122, 5, 'brick')
  setTile(123, 5, 'brick')

  setTile(128, 5, 'brick')
  setTile(129, 5, 'question-coin')
  setTile(130, 5, 'question-coin')
  setTile(131, 5, 'brick')
  setTile(129, 9, 'brick')
  setTile(130, 9, 'brick')

  // 6. Section 5 — Dual Stone Pyramids & Pit 3 Pyramid (cols 134–158)
  addStairsUp(134, 4)
  addStairsDown(140, 4)

  addStairsUp(148, 4, true) // 5 columns wide leading to Pit 3!
  addStairsDown(155, 4)

  // 7. Section 6 — Final Stretch + Iconic 8-Step Grand Staircase (cols 163–189)
  addPipe(163, 2)
  setTile(168, 9, 'brick')
  setTile(169, 9, 'brick')
  setTile(170, 9, 'question-coin')
  setTile(171, 9, 'brick')
  addPipe(179, 2)

  // Grand 8-step finale staircase with classic double-wide top!
  addStairsUp(181, 8, true)

  // 8. Flagpole base block at col 198, row 12
  setTile(FLAGPOLE_COL, GROUND_ROW - 1, 'hard')

  // World 1-1 enemy placement: 小水滴人 (goomba), 綠色青蛙 (koopa), 飛行青鳥 (bluebird)!
  const enemySpawns: EnemySpawn[] = [
    { kind: 'goomba', col: 22, row: GROUND_ROW - 1 },
    { kind: 'bluebird', col: 34, row: 9 }, // Early Flying Bluebird swooping between pipe 1 & 2!
    { kind: 'koopa', col: 41, row: GROUND_ROW - 1 }, // Green Frog hopping between pipes!
    { kind: 'bluebird', col: 49, row: 7 }, // Flying Bluebird swooping over pipe 3!
    { kind: 'goomba', col: 51, row: GROUND_ROW - 1 },
    { kind: 'goomba', col: 53, row: GROUND_ROW - 1 },
    { kind: 'goomba', col: 81, row: 4 }, // Walking along the high brick runway!
    { kind: 'goomba', col: 83, row: 4 },
    { kind: 'bluebird', col: 89, row: 7 }, // Flying Bluebird over Pit 2!
    { kind: 'goomba', col: 97, row: GROUND_ROW - 1 },
    { kind: 'goomba', col: 99, row: GROUND_ROW - 1 },
    { kind: 'koopa', col: 107, row: GROUND_ROW - 1 }, // Green Frog for shell/ball bowling!
    { kind: 'bluebird', col: 115, row: 8 }, // Flying Bluebird near CKS Hall!
    { kind: 'goomba', col: 114, row: GROUND_ROW - 1 },
    { kind: 'goomba', col: 116, row: GROUND_ROW - 1 },
    { kind: 'goomba', col: 124, row: GROUND_ROW - 1 },
    { kind: 'goomba', col: 126, row: GROUND_ROW - 1 },
    { kind: 'bluebird', col: 146, row: 7 }, // Flying Bluebird over the stone pyramids!
    { kind: 'koopa', col: 166, row: GROUND_ROW - 1 }, // Green Frog on final stretch!
    { kind: 'bluebird', col: 173, row: 7 }, // Flying Bluebird before the finale stairs!
    { kind: 'goomba', col: 174, row: GROUND_ROW - 1 },
    { kind: 'goomba', col: 176, row: GROUND_ROW - 1 },
  ]

  return {
    cols: LEVEL_COLS,
    rows: LEVEL_ROWS,
    tiles,
    multiCoinCounts,
    enemySpawns,
  }
}

export function colToX(col: number): number {
  return col * TILE_SIZE
}

export function rowToY(row: number): number {
  return row * TILE_SIZE
}
