import { VIEW_HEIGHT, VIEW_WIDTH } from './types'

/**
 * Pixel-art Taipei cityscape backdrop, iconic Taipei landmarks, and the
 * futuristic faceted NVIDIA Constellation HQ finish building.
 * Every structure is pre-rendered once onto an offscreen pixel canvas so
 * runtime drawing stays locked at 60 FPS with crisp integer pixel edges.
 */

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  if (!ctx) throw new Error('Failed to create offscreen sprite canvas')
  ctx.imageSmoothingEnabled = false
  return [c, ctx]
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}

function drawPixelLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  thickness = 1,
): void {
  ctx.fillStyle = color
  let ix0 = Math.round(x0)
  let iy0 = Math.round(y0)
  const ix1 = Math.round(x1)
  const iy1 = Math.round(y1)
  const dx = Math.abs(ix1 - ix0)
  const dy = Math.abs(iy1 - iy0)
  const sx = ix0 < ix1 ? 1 : -1
  const sy = iy0 < iy1 ? 1 : -1
  let err = dx - dy

  while (true) {
    ctx.fillRect(ix0, iy0, thickness, thickness)
    if (ix0 === ix1 && iy0 === iy1) break
    const e2 = 2 * err
    if (e2 > -dy) {
      err -= dy
      ix0 += sx
    }
    if (e2 < dx) {
      err += dx
      iy0 += sy
    }
  }
}

function fillPixelPolygon(ctx: CanvasRenderingContext2D, points: Array<[number, number]>, color: string): void {
  if (points.length < 3) return
  let minY = Infinity
  let maxY = -Infinity
  for (const [, y] of points) {
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  }
  const yStart = Math.floor(minY)
  const yEnd = Math.ceil(maxY)
  ctx.fillStyle = color

  for (let y = yStart; y <= yEnd; y += 1) {
    const xs: number[] = []
    for (let i = 0; i < points.length; i += 1) {
      const [x1, y1] = points[i]
      const [x2, y2] = points[(i + 1) % points.length]
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
        const t = (y - y1) / (y2 - y1)
        xs.push(x1 + t * (x2 - x1))
      }
    }
    xs.sort((a, b) => a - b)
    for (let i = 0; i < xs.length; i += 2) {
      if (i + 1 >= xs.length) break
      const startX = Math.round(xs[i])
      const endX = Math.round(xs[i + 1])
      if (endX > startX) {
        ctx.fillRect(startX, y, endX - startX, 1)
      }
    }
  }
}

// Crisp tiny 3x5 pixel uppercase font for subtle landmark plaques & NVIDIA logo
const MINI_FONT: Record<string, string[]> = {
  N: ['1001', '1101', '1011', '1001', '1001'],
  V: ['1001', '1001', '1001', '0110', '0110'],
  I: ['111', '010', '010', '010', '111'],
  D: ['110', '101', '101', '101', '110'],
  A: ['010', '101', '111', '101', '101'],
  T: ['111', '010', '010', '010', '010'],
  P: ['110', '101', '110', '100', '100'],
  E: ['111', '100', '110', '100', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '0': ['111', '101', '101', '101', '111'],
}

function drawMiniText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  scale = 1,
): void {
  ctx.fillStyle = color
  let cx = x
  for (const ch of text) {
    const glyph = MINI_FONT[ch]
    if (!glyph) {
      cx += 3 * scale
      continue
    }
    for (let r = 0; r < glyph.length; r += 1) {
      for (let c = 0; c < glyph[r].length; c += 1) {
        if (glyph[r][c] === '1') {
          ctx.fillRect(cx + c * scale, y + r * scale, scale, scale)
        }
      }
    }
    cx += (glyph[0].length + 1) * scale
  }
}

// ============================================================================
// 1. 台北市政府 (TAIPEI CITY HALL) — 8-Bit NES Geometric Style (174 x 88)
// ============================================================================

function buildTaipeiCityHall(): HTMLCanvasElement {
  const w = 174
  const h = 88
  const [c, ctx] = createCanvas(w, h)
  const cx = 87

  const outline = '#2B2622'
  const sandHi = '#EFE0BE'
  const sandMid = '#DEC79A'
  const sandShade = '#BA9F74'
  const brownHi = '#C2A68C'
  const brownMid = '#A68970'
  const brownDark = '#7D6450'
  const winDark = '#3A4B59'
  const winMid = '#5F798C'
  const leafDark = '#3B6E30'
  const leafHi = '#62A844'
  const gold = '#F6C644'
  const stepHi = '#ECE8DF'
  const stepMid = '#C8C3B8'
  const stepDark = '#8E887D'

  // 1. Recessed U-shaped central courtyard back wall
  px(ctx, cx - 32, 24, 64, 58, outline)
  px(ctx, cx - 31, 25, 62, 57, sandMid)
  px(ctx, cx - 31, 25, 62, 3, sandHi)
  // Upper slit windows + lower glass grid in recessed courtyard
  for (let wx = cx - 22; wx <= cx + 18; wx += 6) {
    px(ctx, wx, 30, 3, 4, winDark)
  }
  for (let row = 0; row < 3; row += 1) {
    const wy = 37 + row * 6
    for (let wx = cx - 22; wx <= cx + 18; wx += 6) {
      px(ctx, wx, wy, 4, 4, winMid)
      px(ctx, wx, wy, 4, 1, winDark)
    }
  }

  // 2. Outer left & right mid-height sandstone office wings
  const drawOuterWing = (leftEdge: number, isRight: boolean) => {
    const bw = 42
    px(ctx, leftEdge, 22, bw, 58, outline)
    px(ctx, leftEdge + 1, 23, bw - 2, 56, sandMid)
    px(ctx, leftEdge + 1, 23, bw - 2, 3, sandHi)
    // Stepped outer end setback
    const endX = isRight ? leftEdge + bw - 3 : leftEdge - 3
    px(ctx, endX, 27, 4, 53, outline)
    px(ctx, endX + 1, 28, 2, 51, sandShade)
    // Window grid across mid-height wing
    for (let row = 0; row < 5; row += 1) {
      const wy = 30 + row * 6
      for (let col = 0; col < 6; col += 1) {
        const wx = leftEdge + 5 + col * 5
        px(ctx, wx, wy, 3, 4, winDark)
        px(ctx, wx, wy + 2, 3, 2, winMid)
      }
    }
    // Lower protruding brown-taupe stone wing podium
    const podX = isRight ? leftEdge - 2 : leftEdge - 5
    px(ctx, podX, 60, bw + 7, 22, outline)
    px(ctx, podX + 1, 61, bw + 5, 20, brownMid)
    px(ctx, podX + 1, 61, bw + 5, 3, brownHi)
    // Ribbon windows & dark ground portals along podium
    for (let i = 0; i < 4; i += 1) {
      const rx = podX + 5 + i * 10
      px(ctx, rx, 66, 7, 4, outline)
      px(ctx, rx + 1, 67, 5, 2, winMid)
      px(ctx, rx, 73, 7, 8, outline)
      px(ctx, rx + 1, 74, 5, 7, winDark)
    }
  }
  drawOuterWing(12, false)
  drawOuterWing(w - 54, true)

  // 3. Twin iconic tall sandstone wing towers flanking the U-courtyard!
  const drawTallTower = (leftX: number, isRight: boolean) => {
    // Inner recessed courtyard return wall (3D perspective depth!)
    const innerX = isRight ? leftX - 14 : leftX + 20
    fillPixelPolygon(
      ctx,
      isRight
        ? [
            [leftX, 8],
            [innerX, 20],
            [innerX, 78],
            [leftX, 78],
          ]
        : [
            [leftX + 20, 8],
            [innerX + 14, 20],
            [innerX + 14, 78],
            [leftX + 20, 78],
          ],
      outline,
    )
    fillPixelPolygon(
      ctx,
      isRight
        ? [
            [leftX, 10],
            [innerX + 1, 21],
            [innerX + 1, 77],
            [leftX, 77],
          ]
        : [
            [leftX + 20, 10],
            [innerX + 13, 21],
            [innerX + 13, 77],
            [leftX + 20, 77],
          ],
      isRight ? sandHi : sandShade,
    )
    // Courtyard inner-wall windows
    for (let row = 0; row < 6; row += 1) {
      const wy = 24 + row * 7
      const wx1 = isRight ? leftX - 5 : leftX + 23
      const wx2 = isRight ? leftX - 10 : leftX + 28
      px(ctx, wx1, wy, 2, 4, winDark)
      px(ctx, wx2, wy + 2, 2, 4, winDark)
    }

    // Outer narrow dark-windowed tower cheek
    const sideX = isRight ? leftX + 19 : leftX - 5
    px(ctx, sideX, 12, 6, 68, outline)
    px(ctx, sideX + 1, 13, 4, 66, sandShade)
    for (let row = 0; row < 7; row += 1) {
      px(ctx, sideX + 2, 18 + row * 7, 2, 4, winDark)
    }

    // Front tall smooth sandstone tower pillar face
    px(ctx, leftX, 8, 20, 73, outline)
    px(ctx, leftX + 1, 9, 18, 71, sandMid)
    px(ctx, leftX + 1, 9, 18, 3, sandHi)
    px(ctx, leftX + 1, 9, 5, 71, sandHi)
    // Subtle sandstone ashlar grid lines
    for (const gy of [22, 36, 50, 64]) {
      px(ctx, leftX + 1, gy, 18, 1, sandShade)
    }
    px(ctx, leftX + 10, 12, 1, 68, sandShade)
  }
  drawTallTower(46, false)
  drawTallTower(w - 66, true)

  // 4. Protruding Central Brown-Stone Entrance Pavilion + Rooftop Bushes + 4 Gold Characters
  // Lush green rooftop planter hedges on top of the entrance pavilion
  for (const bx of [cx - 21, cx - 14, cx - 7, cx + 4, cx + 11, cx + 17]) {
    px(ctx, bx - 1, 41, 7, 6, outline)
    px(ctx, bx, 42, 5, 5, leafDark)
    px(ctx, bx, 42, 3, 2, leafHi)
  }

  // Main brown-taupe granite entrance block
  px(ctx, cx - 24, 46, 48, 36, outline)
  px(ctx, cx - 23, 47, 46, 34, brownMid)
  px(ctx, cx - 23, 47, 46, 3, brownHi)
  px(ctx, cx + 14, 47, 9, 34, brownDark)

  // Four iconic golden civic emblem squares ("臺北市政府" / 四金字)
  for (let i = 0; i < 4; i += 1) {
    const gx = cx - 11 + i * 6
    px(ctx, gx, 53, 3, 3, outline)
    px(ctx, gx, 52, 3, 3, gold)
  }

  // Deep recessed grand glass lobby portal + twin entrance pillars
  px(ctx, cx - 15, 61, 30, 21, outline)
  px(ctx, cx - 14, 62, 28, 20, winDark)
  px(ctx, cx - 9, 64, 18, 18, winMid)
  // Glass mullion lines inside lobby
  px(ctx, cx - 9, 71, 18, 1, winDark)
  px(ctx, cx - 1, 64, 2, 18, winDark)
  // Twin brown-stone entrance columns
  px(ctx, cx - 10, 63, 3, 19, brownHi)
  px(ctx, cx + 7, 63, 3, 19, brownHi)

  // 5. Broad Civic Plaza Terrace & Grand Central Entrance Steps
  px(ctx, 4, 80, w - 8, 7, outline)
  px(ctx, 5, 81, w - 10, 5, stepMid)
  px(ctx, 5, 81, w - 10, 2, stepHi)

  // Wide stepped central staircase
  px(ctx, cx - 34, 79, 68, 9, outline)
  px(ctx, cx - 33, 80, 66, 7, stepMid)
  px(ctx, cx - 30, 81, 60, 1, stepHi)
  px(ctx, cx - 31, 83, 62, 1, stepHi)
  px(ctx, cx - 32, 85, 64, 1, stepDark)
  // Stepped side cheek walls on stairs
  for (let s = 0; s < 3; s += 1) {
    px(ctx, cx - 32 - s, 79 + s * 2, 4, 3, stepHi)
    px(ctx, cx + 28 + s, 79 + s * 2, 4, 3, stepHi)
  }

  return c
}

// ============================================================================
// 2. 台北 101 (TAIPEI 101) — 8-Bit NES Geometric Style (98 x 192)
// ============================================================================

function buildTaipei101(): HTMLCanvasElement {
  const w = 98
  const h = 192
  const [c, ctx] = createCanvas(w, h)
  const cx = 49

  const outline = '#1C2E34'
  const tealDark = '#1E5C62'
  const tealMid = '#338C90'
  const tealHi = '#62C7C4'
  const goldHi = '#F8CC48'
  const goldDark = '#C48418'
  const stoneHi = '#ECE6D8'
  const stoneMid = '#CFC8B8'
  const stoneDark = '#989184'
  const silverHi = '#DCE4E8'
  const silverMid = '#A8B6BE'
  const doorDark = '#323E48'

  // 1. Slender striped silver spire + golden stepped pinnacle collar + top turret
  px(ctx, cx - 2, 2, 4, 15, outline)
  px(ctx, cx - 1, 3, 2, 13, silverHi)
  for (let sy = 5; sy <= 13; sy += 3) {
    px(ctx, cx - 1, sy, 2, 1, silverMid)
  }

  // Golden stepped spire collar
  px(ctx, cx - 4, 16, 8, 5, outline)
  px(ctx, cx - 3, 17, 6, 3, goldHi)
  px(ctx, cx - 3, 19, 6, 1, goldDark)

  // Narrow octagonal observation turret with golden ring & battlement crown
  px(ctx, cx - 6, 21, 12, 5, outline)
  px(ctx, cx - 5, 22, 10, 3, silverHi)
  px(ctx, cx - 7, 25, 14, 4, outline)
  px(ctx, cx - 6, 26, 12, 2, goldHi)
  px(ctx, cx - 6, 28, 12, 10, outline)
  px(ctx, cx - 5, 29, 10, 8, tealMid)
  px(ctx, cx - 5, 31, 10, 1, silverHi)
  px(ctx, cx - 5, 34, 10, 1, silverHi)
  // Upper crown collar
  px(ctx, cx - 9, 36, 18, 5, outline)
  px(ctx, cx - 8, 37, 16, 3, stoneHi)
  px(ctx, cx - 6, 36, 3, 2, tealHi)
  px(ctx, cx + 3, 36, 3, 2, tealHi)

  // 2. Eight Iconic Stacked Flared Bamboo Modules with Golden Ruyi Ornaments!
  const tierH = 12
  const startY = 41
  for (let t = 0; t < 8; t += 1) {
    const ty = startY + t * tierH
    const topHalf = 14
    const botHalf = 11

    fillPixelPolygon(
      ctx,
      [
        [cx - topHalf - 1, ty],
        [cx + topHalf + 1, ty],
        [cx + botHalf + 1, ty + tierH],
        [cx - botHalf - 1, ty + tierH],
      ],
      outline,
    )
    fillPixelPolygon(
      ctx,
      [
        [cx - topHalf, ty + 1],
        [cx + topHalf, ty + 1],
        [cx + botHalf, ty + tierH - 1],
        [cx - botHalf, ty + tierH - 1],
      ],
      tealMid,
    )
    // Left sunlit glass facet & right shadow facet
    fillPixelPolygon(
      ctx,
      [
        [cx - topHalf + 1, ty + 1],
        [cx - 2, ty + 1],
        [cx - 2, ty + tierH - 1],
        [cx - botHalf + 1, ty + tierH - 1],
      ],
      tealHi,
    )
    fillPixelPolygon(
      ctx,
      [
        [cx + 4, ty + 1],
        [cx + topHalf, ty + 1],
        [cx + botHalf, ty + tierH - 1],
        [cx + 3, ty + tierH - 1],
      ],
      tealDark,
    )

    // Crisp horizontal glass mullion lines & vertical corner ribs
    px(ctx, cx - 12, ty + 4, 24, 1, tealDark)
    px(ctx, cx - 11, ty + 8, 22, 1, tealDark)
    px(ctx, cx - 7, ty + 1, 1, tierH - 2, tealDark)
    px(ctx, cx + 6, ty + 1, 1, tierH - 2, tealDark)

    // Iconic upturned golden ruyi corner accents on left & right eaves
    px(ctx, cx - topHalf - 2, ty, 3, 4, outline)
    px(ctx, cx - topHalf - 1, ty + 1, 2, 2, goldHi)
    px(ctx, cx + topHalf - 1, ty, 3, 4, outline)
    px(ctx, cx + topHalf - 1, ty + 1, 2, 2, goldHi)

    // Iconic center-top golden T-shaped ruyi emblem on every bamboo tier!
    px(ctx, cx - 3, ty, 6, 3, outline)
    px(ctx, cx - 2, ty + 1, 4, 2, goldHi)
    px(ctx, cx - 1, ty + 2, 2, 3, outline)
    px(ctx, cx - 1, ty + 2, 2, 2, goldDark)
  }

  // 3. Silver Belt Band & Iconic Golden Circular Ancient Coin Medallion (古錢徽飾)
  const beltY = startY + 8 * tierH // 137
  px(ctx, cx - 14, beltY - 2, 28, 6, outline)
  px(ctx, cx - 13, beltY - 1, 26, 4, stoneHi)
  px(ctx, cx - 14, beltY - 2, 3, 6, goldHi)
  px(ctx, cx + 11, beltY - 2, 3, 6, goldHi)

  // Golden circular coin ornament right at center
  px(ctx, cx - 5, beltY - 4, 10, 10, outline)
  px(ctx, cx - 4, beltY - 3, 8, 8, goldHi)
  px(ctx, cx - 2, beltY - 1, 4, 4, tealHi)
  px(ctx, cx - 1, beltY, 2, 2, tealMid)

  // 4. Tapered Lower Glass Tower Base with Center Silver Louver Stripes
  const baseTop = beltY + 4 // 141
  fillPixelPolygon(
    ctx,
    [
      [cx - 12, baseTop],
      [cx + 12, baseTop],
      [cx + 17, h - 8],
      [cx - 17, h - 8],
    ],
    outline,
  )
  fillPixelPolygon(
    ctx,
    [
      [cx - 11, baseTop + 1],
      [cx + 11, baseTop + 1],
      [cx + 16, h - 9],
      [cx - 16, h - 9],
    ],
    tealMid,
  )
  // Center vertical silver-white louver panel
  px(ctx, cx - 5, baseTop + 2, 10, h - baseTop - 16, silverHi)
  for (let ly = baseTop + 4; ly < h - 18; ly += 3) {
    px(ctx, cx - 5, ly, 10, 1, silverMid)
  }
  // Flanking dark glass window stripes on tapered base
  for (let ly = baseTop + 4; ly < h - 14; ly += 4) {
    px(ctx, cx - 11, ly, 5, 2, tealDark)
    px(ctx, cx + 6, ly, 5, 2, tealDark)
  }

  // 5. Stepped Warm-Beige Shopping Mall Podium Wings + Central Grand Portico & Steps
  // Upper podium setback steps
  px(ctx, cx - 27, h - 28, 14, 24, outline)
  px(ctx, cx - 26, h - 27, 12, 22, stoneMid)
  px(ctx, cx - 26, h - 27, 12, 2, stoneHi)
  px(ctx, cx + 13, h - 28, 14, 24, outline)
  px(ctx, cx + 14, h - 27, 12, 22, stoneMid)
  px(ctx, cx + 14, h - 27, 12, 2, stoneHi)

  // Mid podium setback wings
  px(ctx, cx - 35, h - 23, 21, 19, outline)
  px(ctx, cx - 34, h - 22, 19, 17, stoneHi)
  px(ctx, cx - 34, h - 19, 19, 2, stoneMid)
  px(ctx, cx + 14, h - 23, 21, 19, outline)
  px(ctx, cx + 15, h - 22, 19, 17, stoneHi)
  px(ctx, cx + 15, h - 19, 19, 2, stoneMid)

  // Lower wide stone podium wings with recessed dark windows
  px(ctx, 6, h - 18, 28, 14, outline)
  px(ctx, 7, h - 17, 26, 12, stoneMid)
  px(ctx, 7, h - 17, 26, 3, stoneHi)
  px(ctx, w - 34, h - 18, 28, 14, outline)
  px(ctx, w - 33, h - 17, 26, 12, stoneMid)
  px(ctx, w - 33, h - 17, 26, 3, stoneHi)
  for (let i = 0; i < 3; i += 1) {
    px(ctx, 11 + i * 7, h - 12, 5, 6, doorDark)
    px(ctx, w - 30 + i * 7, h - 12, 5, 6, doorDark)
  }

  // Grand central white-stone entrance portico
  px(ctx, cx - 12, h - 21, 24, 17, outline)
  px(ctx, cx - 11, h - 20, 22, 4, stoneHi)
  px(ctx, cx - 10, h - 16, 20, 12, doorDark)
  px(ctx, cx - 10, h - 16, 4, 12, stoneHi)
  px(ctx, cx + 6, h - 16, 4, 12, stoneHi)
  px(ctx, cx - 5, h - 13, 10, 9, '#506472')
  px(ctx, cx - 1, h - 13, 2, 9, doorDark)

  // Wide stepped plaza terrace base & central entrance stairs
  px(ctx, 2, h - 6, w - 4, 6, outline)
  px(ctx, 3, h - 5, w - 6, 4, stoneMid)
  px(ctx, 3, h - 5, w - 6, 2, stoneHi)
  px(ctx, cx - 18, h - 7, 36, 7, outline)
  px(ctx, cx - 17, h - 6, 34, 5, stoneMid)
  px(ctx, cx - 15, h - 6, 30, 1, stoneHi)
  px(ctx, cx - 16, h - 4, 32, 1, stoneHi)
  px(ctx, cx - 17, h - 2, 34, 1, stoneDark)

  return c
}

// ============================================================================
// 2.5. 台北大巨蛋 (TAIPEI DOME) — 8-Bit NES Geometric Style (176 x 70)
// ============================================================================

function buildTaipeiDome(): HTMLCanvasElement {
  const w = 176
  const h = 70
  const [c, ctx] = createCanvas(w, h)
  const cx = 88

  const outline = '#242B35'
  const domeHi = '#EFF4F8'
  const domeMid = '#CBD5E0'
  const domeShade = '#98A6B5'
  const domeRib = '#69788A'
  const tealDark = '#294859'
  const tealMid = '#4E8299'
  const tealHi = '#84B9CD'
  const concHi = '#E4E7EB'
  const concMid = '#BFC6CE'
  const concDark = '#7E8894'
  const lobbyDark = '#2D3A47'
  const lobbyGlass = '#58758A'
  const navy = '#1E3C6B'
  const gold = '#F4C438'

  // 1. Broad oval titanium dome shell (stepped 8-bit silhouette matching reference!)
  const domeOuter: Array<[number, number]> = [
    [cx - 22, 6],
    [cx + 22, 6],
    [cx + 48, 10],
    [cx + 68, 18],
    [cx + 80, 29],
    [cx + 84, 42],
    [cx + 84, 60],
    [cx - 84, 60],
    [cx - 84, 42],
    [cx - 80, 29],
    [cx - 68, 18],
    [cx - 48, 10],
  ]
  fillPixelPolygon(ctx, domeOuter, outline)

  const domeInner: Array<[number, number]> = [
    [cx - 21, 8],
    [cx + 21, 8],
    [cx + 46, 12],
    [cx + 66, 20],
    [cx + 78, 30],
    [cx + 82, 42],
    [cx + 82, 59],
    [cx - 82, 59],
    [cx - 82, 42],
    [cx - 78, 30],
    [cx - 66, 20],
    [cx - 46, 12],
  ]
  fillPixelPolygon(ctx, domeInner, domeMid)

  // Left-upper sunlit titanium highlight band
  fillPixelPolygon(
    ctx,
    [
      [cx - 20, 8],
      [cx + 16, 8],
      [cx + 10, 28],
      [cx - 75, 29],
      [cx - 65, 20],
      [cx - 45, 12],
    ],
    domeHi,
  )

  // Right-side curved metallic shading
  fillPixelPolygon(
    ctx,
    [
      [cx + 34, 11],
      [cx + 46, 12],
      [cx + 66, 20],
      [cx + 78, 30],
      [cx + 82, 42],
      [cx + 50, 42],
      [cx + 44, 24],
    ],
    domeShade,
  )

  // Clean 8-bit horizontal roof seam arcs & radial structural ribs
  px(ctx, cx - 54, 15, 108, 1, domeRib)
  px(ctx, cx - 72, 24, 144, 1, domeRib)
  drawPixelLine(ctx, cx - 18, 8, cx - 32, 32, domeRib, 1)
  drawPixelLine(ctx, cx + 18, 8, cx + 32, 32, domeRib, 1)
  drawPixelLine(ctx, cx - 42, 12, cx - 64, 34, domeRib, 1)
  drawPixelLine(ctx, cx + 42, 12, cx + 64, 34, domeRib, 1)

  // 2. Dual sweeping teal-blue glass curtain-wall ribbons wrapping the dome
  // Upper ribbon
  px(ctx, cx - 82, 33, 164, 6, outline)
  px(ctx, cx - 81, 34, 162, 4, tealMid)
  px(ctx, cx - 81, 34, 162, 1, tealHi)
  // Raised center section of upper glass ribbon
  px(ctx, cx - 26, 30, 52, 6, outline)
  px(ctx, cx - 25, 31, 50, 4, tealMid)
  px(ctx, cx - 25, 31, 50, 1, tealHi)

  // Silver fascia belt separating the two glass ribbons
  px(ctx, cx - 82, 39, 164, 6, outline)
  px(ctx, cx - 81, 40, 162, 4, concHi)
  px(ctx, cx - 81, 43, 162, 1, concDark)

  // Central protruding silver signage fascia with iconic 6 navy/gold blocks
  px(ctx, cx - 28, 36, 56, 9, outline)
  px(ctx, cx - 27, 37, 54, 7, concHi)
  px(ctx, cx - 27, 43, 54, 1, concMid)
  for (let i = 0; i < 6; i += 1) {
    const sx = cx - 15 + i * 5
    px(ctx, sx, 39, 3, 3, navy)
    if (i === 1 || i === 5) {
      px(ctx, sx, 41, 3, 1, gold)
    }
  }

  // Lower glass ribbon
  px(ctx, cx - 82, 45, 164, 5, outline)
  px(ctx, cx - 81, 46, 162, 3, tealMid)
  px(ctx, cx - 81, 46, 162, 1, tealHi)

  // Crisp vertical glass mullions across both teal ribbons
  for (let mx = cx - 78; mx <= cx + 78; mx += 5) {
    if (mx < cx - 28 || mx > cx + 28) {
      px(ctx, mx, 34, 1, 4, tealDark)
    } else {
      px(ctx, mx, 31, 1, 4, tealDark)
    }
    px(ctx, mx, 46, 1, 3, tealDark)
  }

  // 3. Ground-level recessed entrance concourse & flanking colonnade
  px(ctx, cx - 80, 50, 160, 13, outline)
  px(ctx, cx - 79, 51, 158, 11, lobbyDark)

  // Flanking concourse glass bays + bold white vertical pillars
  for (let i = 0; i < 5; i += 1) {
    const lx = cx - 76 + i * 10
    const rx = cx + 30 + i * 10
    px(ctx, lx + 3, 52, 6, 9, lobbyGlass)
    px(ctx, lx, 51, 3, 11, concHi)
    px(ctx, rx + 3, 52, 6, 9, lobbyGlass)
    px(ctx, rx, 51, 3, 11, concHi)
  }

  // Central grand recessed entrance lobby + low flat canopy
  px(ctx, cx - 28, 49, 56, 14, outline)
  px(ctx, cx - 27, 50, 54, 12, lobbyDark)
  px(ctx, cx - 24, 51, 48, 11, lobbyGlass)
  // Entrance canopy awning
  px(ctx, cx - 18, 53, 36, 4, outline)
  px(ctx, cx - 17, 54, 34, 2, concHi)
  // Entrance lobby columns & dark doorways
  px(ctx, cx - 27, 50, 3, 12, concHi)
  px(ctx, cx + 24, 50, 3, 12, concHi)
  px(ctx, cx - 14, 57, 3, 5, concHi)
  px(ctx, cx + 11, 57, 3, 5, concHi)
  px(ctx, cx - 9, 57, 18, 5, lobbyDark)
  px(ctx, cx - 1, 57, 2, 5, concMid)

  // 4. Stepped concrete plaza podium & wide central entrance stairs
  px(ctx, 4, 62, w - 8, 8, outline)
  px(ctx, 5, 63, w - 10, 6, concMid)
  px(ctx, 5, 63, w - 10, 2, concHi)
  px(ctx, 5, 67, w - 10, 2, concDark)

  // Central entrance steps
  px(ctx, cx - 34, 62, 68, 8, outline)
  px(ctx, cx - 33, 63, 66, 6, concMid)
  px(ctx, cx - 31, 64, 62, 1, concHi)
  px(ctx, cx - 32, 66, 64, 1, concHi)
  px(ctx, cx - 33, 68, 66, 1, concDark)

  return c
}

// ============================================================================
// 3. 國父紀念館 (SUN YAT-SEN MEMORIAL HALL) — 8-Bit NES Geometric Style (164 x 72)
// ============================================================================

function buildSunYatSenHall(): HTMLCanvasElement {
  const w = 164
  const h = 72
  const [c, ctx] = createCanvas(w, h)
  const cx = 82

  const outline = '#24201C'
  const stoneHi = '#EDE9DD'
  const stoneMid = '#D0CAC0'
  const stoneDark = '#9A9387'
  const roofHi = '#F8C444'
  const roofMid = '#E08E24'
  const roofDark = '#B05D14'
  const redWall = '#C24D34'
  const redDark = '#8E3320'
  const plaqueBlue = '#1D4278'
  const bayDark = '#30343E'
  const glass = '#4F6270'
  const crimson = '#C4384E'

  // 1. Left & Right concave sweeping golden wing roofs (bold 8-bit flat polygons)
  // Upper wing shoulders behind the eaves
  px(ctx, 41, 10, 14, 7, outline)
  px(ctx, 42, 11, 12, 5, stoneMid)
  px(ctx, 42, 11, 12, 2, stoneHi)

  px(ctx, w - 55, 10, 14, 7, outline)
  px(ctx, w - 54, 11, 12, 5, stoneMid)
  px(ctx, w - 54, 11, 12, 2, stoneHi)

  const drawWingRoof = (mirror: boolean) => {
    const mapX = (x: number) => (mirror ? w - x : x)
    const poly = (pts: Array<[number, number]>, color: string) =>
      fillPixelPolygon(
        ctx,
        pts.map(([x, y]) => [mapX(x), y]),
        color,
      )

    // Outer dark outline of concave upturned wing roof
    poly(
      [
        [54, 14],
        [43, 14],
        [36, 20],
        [24, 24],
        [12, 23],
        [2, 18],
        [4, 26],
        [15, 31],
        [54, 34],
      ],
      outline,
    )

    // Main flat golden-orange glazed roof slope
    poly(
      [
        [53, 16],
        [44, 16],
        [36, 22],
        [24, 26],
        [12, 25],
        [5, 21],
        [8, 26],
        [18, 29],
        [53, 30],
      ],
      roofMid,
    )

    // Crisp bright gold highlight band along top curve & upturned wing tip
    poly(
      [
        [52, 16],
        [44, 16],
        [36, 22],
        [24, 26],
        [12, 25],
        [5, 21],
        [7, 23],
        [13, 27],
        [26, 27],
        [38, 23],
        [45, 18],
        [52, 18],
      ],
      roofHi,
    )

    // Clean 8-bit vertical roof tile ribs (spaced every 5px, no busy dithering)
    for (let rx = 20; rx <= 49; rx += 5) {
      const topY = rx > 42 ? 17 : rx > 33 ? 21 : 25
      drawPixelLine(ctx, mapX(rx), topY, mapX(rx - 2), 29, roofDark, 1)
    }

    // Crisp cantilevered stone eave beam underneath roof
    poly(
      [
        [6, 26],
        [16, 30],
        [54, 30],
        [54, 34],
        [15, 34],
        [8, 29],
      ],
      outline,
    )
    poly(
      [
        [9, 28],
        [16, 31],
        [53, 31],
        [53, 33],
        [16, 33],
        [11, 29],
      ],
      stoneHi,
    )
  }

  drawWingRoof(false)
  drawWingRoof(true)

  // 2. Left & Right Colonnade Wings (vermilion inner walls + bold off-white pillars)
  const drawWingBody = (leftEdge: number, rightEdge: number) => {
    const bw = rightEdge - leftEdge
    px(ctx, leftEdge, 33, bw, 25, outline)
    px(ctx, leftEdge + 1, 34, bw - 2, 23, redWall)
    // Eave shadow & top cornice strip
    px(ctx, leftEdge + 1, 34, bw - 2, 3, stoneMid)
    px(ctx, leftEdge + 1, 37, bw - 2, 2, redDark)

    // Bold 8-bit concrete colonnade pillars
    const pillarCount = 4
    const step = Math.floor((bw - 4) / (pillarCount - 1))
    for (let i = 0; i < pillarCount; i += 1) {
      const px0 = leftEdge + i * step
      px(ctx, px0, 34, 4, 24, outline)
      px(ctx, px0 + 1, 34, 2, 23, stoneHi)
      px(ctx, px0 + 2, 34, 1, 23, stoneDark)
    }
  }

  drawWingBody(15, 55)
  drawWingBody(109, 149)

  // 3. Iconic Raised Central Flat-Topped Portico ("起翹中央大門")
  // Central recessed hall block
  px(ctx, 54, 10, 56, 48, outline)
  px(ctx, 55, 11, 54, 47, bayDark)

  // Heavy top horizontal concrete lintel beam
  px(ctx, 55, 11, 54, 7, stoneMid)
  px(ctx, 55, 11, 54, 3, stoneHi)
  px(ctx, 55, 17, 54, 1, outline)

  // Chunky 8-bit toothed bracket blocks (斗拱) under the lintel
  for (let bx = 58; bx <= 102; bx += 6) {
    px(ctx, bx, 18, 4, 3, stoneMid)
    px(ctx, bx, 18, 4, 1, stoneHi)
  }

  // Signature navy-blue horizontal plaque with 5 centered golden character squares
  px(ctx, cx - 14, 21, 28, 7, outline)
  px(ctx, cx - 13, 22, 26, 5, plaqueBlue)
  for (let i = 0; i < 5; i += 1) {
    px(ctx, cx - 9 + i * 4, 24, 2, 2, roofHi)
  }

  // Grand central portico columns & vertical grille bays
  // Central glass doorway behind grille
  px(ctx, cx - 9, 32, 18, 22, glass)
  // Vertical door mullions inside center & side bays
  for (const mx of [62, 66, 74, 79, 85, 90, 98, 102]) {
    px(ctx, mx, 30, 2, 27, stoneDark)
  }
  // Horizontal transom bars
  px(ctx, 58, 29, 48, 2, stoneMid)
  px(ctx, 58, 49, 48, 2, stoneDark)
  // Signature crimson center accent ribbon
  px(ctx, cx - 5, 48, 10, 3, crimson)

  // Four bold vertical concrete portico pillars
  for (const colX of [56, 70, 90, 104]) {
    px(ctx, colX, 20, 4, 38, outline)
    px(ctx, colX + 1, 20, 2, 37, stoneHi)
    px(ctx, colX + 2, 20, 1, 37, stoneMid)
  }

  // Twin iconic tall curving cheek-walls / vertical ribs flanking the central portico
  const drawRib = (mirror: boolean) => {
    const mapX = (x: number) => (mirror ? w - x : x)
    const poly = (pts: Array<[number, number]>, color: string) =>
      fillPixelPolygon(
        ctx,
        pts.map(([x, y]) => [mapX(x), y]),
        color,
      )
    poly(
      [
        [51, 6],
        [56, 6],
        [56, 36],
        [49, 36],
        [49, 30],
        [51, 24],
      ],
      outline,
    )
    poly(
      [
        [52, 7],
        [55, 7],
        [55, 34],
        [51, 34],
        [51, 29],
        [52, 24],
      ],
      stoneHi,
    )
    px(ctx, mapX(54), 8, 1, 26, stoneDark)
  }
  drawRib(false)
  drawRib(true)

  // 4. Broad Monumental Terrace Base, Vermilion-Accented Balustrade & Central Stairs
  px(ctx, 10, 57, w - 20, 13, outline)
  px(ctx, 11, 58, w - 22, 11, stoneMid)
  px(ctx, 11, 58, w - 22, 2, stoneHi)
  px(ctx, 11, 66, w - 22, 3, stoneDark)

  // Balustrade openings with crisp vermilion backing on left & right wings
  for (let bx = 14; bx <= 48; bx += 7) {
    px(ctx, bx, 61, 4, 3, redWall)
    px(ctx, w - bx - 4, 61, 4, 3, redWall)
  }

  // Wide central grand stone staircase with stepped cheek walls
  px(ctx, cx - 30, 57, 60, 15, outline)
  px(ctx, cx - 29, 58, 58, 13, stoneMid)
  for (let s = 0; s < 4; s += 1) {
    const sy = 59 + s * 3
    const half = 25 + s * 1
    px(ctx, cx - half, sy, half * 2, 1, stoneHi)
    px(ctx, cx - half, sy + 2, half * 2, 1, stoneDark)
  }
  // Diagonal stepped stair cheek-walls on left & right
  for (let s = 0; s < 4; s += 1) {
    px(ctx, cx - 27 - s, 58 + s * 3, 3, 3, stoneHi)
    px(ctx, cx + 24 + s, 58 + s * 3, 3, 3, stoneHi)
  }

  return c
}

// ============================================================================
// 4. 中正紀念堂 (CHIANG KAI-SHEK MEMORIAL HALL) — 8-Bit NES Geometric (166 x 106)
// ============================================================================

function buildCKSMemorialHall(): HTMLCanvasElement {
  const w = 166
  const h = 106
  const [c, ctx] = createCanvas(w, h)
  const cx = 83

  const outline = '#242830'
  const blueDark = '#15346B'
  const blueMid = '#22509C'
  const blueBright = '#3E79D1'
  const blueRib = '#7EB2F0'
  const eaveGray = '#9EA4AE'
  const eaveLight = '#CDD2DA'
  const marbleHi = '#F7F5EE'
  const marbleMid = '#E3DFD4'
  const marbleShade = '#BEB8AA'
  const goldHi = '#F8CA4A'
  const goldMid = '#D99422'
  const doorRed = '#8A2E2A'
  const doorRedHi = '#AD423C'
  const doorDark = '#282A30'

  // 1. Golden lotus finial (金頂寶珠)
  px(ctx, cx - 1, 2, 2, 3, goldMid)
  px(ctx, cx - 4, 4, 8, 8, outline)
  px(ctx, cx - 3, 5, 6, 6, goldMid)
  px(ctx, cx - 2, 5, 3, 4, goldHi)
  px(ctx, cx - 5, 10, 10, 3, outline)
  px(ctx, cx - 4, 11, 8, 2, goldHi)

  // 2. Upper concave royal-blue octagonal roof with upturned eaves + gray bracket soffit
  fillPixelPolygon(
    ctx,
    [
      [cx - 5, 13],
      [cx + 5, 13],
      [cx + 16, 22],
      [cx + 30, 27],
      [cx + 34, 30],
      [cx + 28, 34],
      [cx - 28, 34],
      [cx - 34, 30],
      [cx - 30, 27],
      [cx - 16, 22],
    ],
    outline,
  )
  fillPixelPolygon(
    ctx,
    [
      [cx - 4, 14],
      [cx + 4, 14],
      [cx + 15, 23],
      [cx + 29, 28],
      [cx + 31, 30],
      [cx - 31, 30],
      [cx - 29, 28],
      [cx - 15, 23],
    ],
    blueMid,
  )
  // Left sunlit roof slope & right shaded slope
  fillPixelPolygon(
    ctx,
    [
      [cx - 4, 14],
      [cx, 14],
      [cx - 5, 30],
      [cx - 31, 30],
      [cx - 29, 28],
      [cx - 15, 23],
    ],
    blueBright,
  )
  fillPixelPolygon(
    ctx,
    [
      [cx + 4, 14],
      [cx + 15, 23],
      [cx + 29, 28],
      [cx + 31, 30],
      [cx + 10, 30],
    ],
    blueDark,
  )
  // Crisp white-blue octagonal roof ribs
  drawPixelLine(ctx, cx - 3, 14, cx - 15, 29, blueRib, 1)
  drawPixelLine(ctx, cx + 3, 14, cx + 15, 29, blueRib, 1)
  drawPixelLine(ctx, cx, 14, cx, 29, blueDark, 1)

  // Upper shaded gray-white bracket soffit band (斗拱層)
  px(ctx, cx - 26, 30, 52, 7, outline)
  px(ctx, cx - 25, 31, 50, 5, eaveGray)
  px(ctx, cx - 25, 31, 50, 2, eaveLight)
  for (let bx = cx - 22; bx <= cx + 20; bx += 5) {
    px(ctx, bx, 33, 2, 2, outline)
  }

  // 3. Lower wider concave royal-blue octagonal roof tier + bracket soffit
  fillPixelPolygon(
    ctx,
    [
      [cx - 26, 36],
      [cx + 26, 36],
      [cx + 39, 41],
      [cx + 35, 48],
      [cx - 35, 48],
      [cx - 39, 41],
    ],
    outline,
  )
  fillPixelPolygon(
    ctx,
    [
      [cx - 25, 37],
      [cx + 25, 37],
      [cx + 37, 42],
      [cx - 37, 42],
    ],
    blueMid,
  )
  fillPixelPolygon(
    ctx,
    [
      [cx - 25, 37],
      [cx - 6, 37],
      [cx - 10, 42],
      [cx - 37, 42],
    ],
    blueBright,
  )
  fillPixelPolygon(
    ctx,
    [
      [cx + 12, 37],
      [cx + 25, 37],
      [cx + 37, 42],
      [cx + 18, 42],
    ],
    blueDark,
  )
  // Lower bracket soffit under wide blue eaves
  px(ctx, cx - 33, 42, 66, 6, outline)
  px(ctx, cx - 32, 43, 64, 4, eaveGray)
  px(ctx, cx - 32, 43, 64, 2, eaveLight)
  for (let bx = cx - 28; bx <= cx + 26; bx += 5) {
    px(ctx, bx, 45, 2, 2, outline)
  }

  // 4. Tapered gleaming white marble main hall (微斜外擴白大理石牆)
  fillPixelPolygon(
    ctx,
    [
      [cx - 31, 48],
      [cx + 31, 48],
      [cx + 37, 81],
      [cx - 37, 81],
    ],
    outline,
  )
  fillPixelPolygon(
    ctx,
    [
      [cx - 30, 49],
      [cx + 30, 49],
      [cx + 36, 80],
      [cx - 36, 80],
    ],
    marbleHi,
  )
  // Subtle eave drop shadow & side pier bevels
  px(ctx, cx - 30, 49, 60, 3, marbleMid)
  px(ctx, cx - 32, 54, 16, 2, marbleShade)
  px(ctx, cx + 16, 54, 16, 2, marbleShade)
  px(ctx, cx - 16, 54, 1, 26, marbleMid)
  px(ctx, cx + 15, 54, 1, 26, marbleMid)

  // Signature vertical gold-framed navy plaque (中正紀念堂直匾)
  px(ctx, cx - 5, 45, 10, 12, outline)
  px(ctx, cx - 4, 46, 8, 10, goldHi)
  px(ctx, cx - 2, 48, 4, 6, blueDark)
  px(ctx, cx - 1, 49, 2, 1, goldHi)
  px(ctx, cx - 1, 52, 2, 1, goldHi)

  // Grand arched ceremonial portal with burgundy paneled wooden doors
  px(ctx, cx - 12, 63, 24, 18, outline)
  px(ctx, cx - 10, 60, 20, 4, outline)
  px(ctx, cx - 7, 58, 14, 3, outline)
  px(ctx, cx - 11, 64, 22, 17, marbleMid)
  px(ctx, cx - 9, 61, 18, 4, marbleMid)
  px(ctx, cx - 6, 59, 12, 3, marbleMid)

  // Burgundy wooden arch surround & dark inner hall doorway
  px(ctx, cx - 9, 65, 18, 16, outline)
  px(ctx, cx - 7, 62, 14, 4, outline)
  px(ctx, cx - 8, 66, 16, 15, doorRed)
  px(ctx, cx - 6, 63, 12, 4, doorRedHi)
  px(ctx, cx - 4, 69, 8, 12, doorDark)

  // 5. Three-tiered wide white marble podium with balustrades + twin stairs & central 丹陛 ramp
  const drawTier = (halfW: number, y: number, th: number) => {
    px(ctx, cx - halfW, y, halfW * 2, th, outline)
    px(ctx, cx - halfW + 1, y + 1, halfW * 2 - 2, th - 2, marbleHi)
    px(ctx, cx - halfW + 1, y + th - 3, halfW * 2 - 2, 2, marbleMid)
    // Repeating 8-bit marble balustrade pickets along top edge
    for (let bx = cx - halfW + 2; bx <= cx + halfW - 4; bx += 4) {
      px(ctx, bx, y - 3, 2, 3, outline)
      px(ctx, bx, y - 2, 1, 2, marbleHi)
    }
  }

  drawTier(54, 80, 9)
  drawTier(68, 86, 9)
  drawTier(81, 93, 12)

  // Twin flanking gray staircases + broad central white marble ramp (丹陛)
  px(ctx, cx - 38, 81, 76, 25, outline)
  // Left & right gray stairs
  for (let s = 0; s < 8; s += 1) {
    const sy = 82 + s * 3
    px(ctx, cx - 36, sy, 23, 2, marbleMid)
    px(ctx, cx - 36, sy + 2, 23, 1, marbleShade)
    px(ctx, cx + 13, sy, 23, 2, marbleMid)
    px(ctx, cx + 13, sy + 2, 23, 1, marbleShade)
  }
  // Central white marble imperial ramp (丹陛) with subtle relief lines
  px(ctx, cx - 13, 81, 26, 24, outline)
  px(ctx, cx - 12, 82, 24, 22, marbleHi)
  px(ctx, cx - 10, 82, 2, 22, marbleMid)
  px(ctx, cx + 8, 82, 2, 22, marbleMid)
  px(ctx, cx - 5, 88, 10, 4, marbleMid)
  px(ctx, cx - 6, 96, 12, 4, marbleMid)

  // Diagonal white balustrade rails flanking the twin staircases
  for (let s = 0; s < 8; s += 1) {
    px(ctx, cx - 31 - s, 80 + s * 3, 3, 3, marbleHi)
    px(ctx, cx + 28 + s, 80 + s * 3, 3, 3, marbleHi)
  }

  return c
}

// ============================================================================
// 5. 總統府 (PRESIDENTIAL OFFICE BUILDING) — 8-Bit NES Geometric (178 x 114)
// ============================================================================

function buildPresidentialOffice(): HTMLCanvasElement {
  const w = 178
  const h = 114
  const [c, ctx] = createCanvas(w, h)
  const cx = 89

  const outline = '#2B2524'
  const brick = '#BC4434'
  const brickHi = '#D65A47'
  const brickDark = '#8C2D22'
  const stoneHi = '#F2EFE6'
  const stoneMid = '#D6D1C5'
  const stoneShade = '#A8A296'
  const copperHi = '#94C9B0'
  const copperMid = '#6FA48C'
  const copperDark = '#497360'
  const win = '#2B343E'
  const winMid = '#4A5966'

  // 1. Tall Iconic Central Tower (spire + white dome cap + ornate banded crown + red shaft)
  // Slender dark needle spire
  px(ctx, cx - 1, 2, 2, 10, outline)
  // Stepped pale-stone tower dome cap
  fillPixelPolygon(
    ctx,
    [
      [cx - 3, 11],
      [cx + 3, 11],
      [cx + 9, 18],
      [cx - 9, 18],
    ],
    outline,
  )
  fillPixelPolygon(
    ctx,
    [
      [cx - 2, 12],
      [cx + 2, 12],
      [cx + 7, 17],
      [cx - 7, 17],
    ],
    stoneHi,
  )
  px(ctx, cx - 3, 14, 6, 3, stoneShade)

  // Ornate upper observation crown (wider white-and-red Renaissance gallery)
  px(ctx, cx - 10, 18, 20, 18, outline)
  px(ctx, cx - 9, 19, 18, 16, stoneHi)
  px(ctx, cx - 8, 21, 16, 12, brick)
  // Vertical white pilasters & central arched observation window
  px(ctx, cx - 6, 20, 2, 14, stoneHi)
  px(ctx, cx + 4, 20, 2, 14, stoneHi)
  px(ctx, cx - 3, 22, 6, 8, win)
  px(ctx, cx - 2, 21, 4, 2, win)
  // Crisp white horizontal crown cornice bands
  px(ctx, cx - 9, 25, 18, 2, stoneHi)
  px(ctx, cx - 9, 32, 18, 3, stoneMid)
  px(ctx, cx - 9, 32, 18, 1, stoneHi)

  // Tall slender red-brick central tower shaft
  px(ctx, cx - 8, 35, 16, 28, outline)
  px(ctx, cx - 7, 36, 14, 27, brick)
  px(ctx, cx - 7, 36, 3, 27, brickHi)
  px(ctx, cx + 4, 36, 3, 27, brickDark)
  // Tower white cornice & vertical center windows
  px(ctx, cx - 7, 36, 14, 2, stoneHi)
  px(ctx, cx - 2, 41, 4, 5, win)
  px(ctx, cx - 2, 46, 4, 1, stoneHi)
  px(ctx, cx - 2, 50, 4, 5, win)
  px(ctx, cx - 2, 55, 4, 1, stoneHi)

  // 2. Iconic Verdigris Mint-Green Copper Wing Roofs + Dormers (銅綠屋頂!)
  px(ctx, 18, 60, w - 36, 7, outline)
  px(ctx, 19, 61, w - 38, 5, copperMid)
  px(ctx, 19, 61, w - 38, 2, copperHi)
  px(ctx, 19, 65, w - 38, 1, copperDark)
  // Cute copper-green roof dormers
  for (const dx of [36, 56, w - 40, w - 60]) {
    px(ctx, dx, 57, 4, 4, outline)
    px(ctx, dx + 1, 58, 2, 3, stoneHi)
  }

  // 3. Long Red-Brick & White-Banded Symmetrical Palace Wings (辰野風格紅白橫帶)
  px(ctx, 4, 66, w - 8, 46, outline)
  px(ctx, 5, 67, w - 10, 44, brick)
  // Crisp horizontal white stone bands across the entire facade
  for (const by of [67, 73, 83, 94, 105]) {
    px(ctx, 5, by, w - 10, by === 105 ? 6 : 2, stoneHi)
  }
  px(ctx, 5, 108, w - 10, 3, stoneMid)

  // Row of classic white semicircular arched arcade bays across both main wings!
  const drawWingBays = (startX: number, count: number) => {
    for (let i = 0; i < count; i += 1) {
      const bx = startX + i * 10
      // Upper white arch & dark semicircular window
      px(ctx, bx, 75, 8, 9, stoneHi)
      px(ctx, bx + 1, 77, 6, 7, win)
      px(ctx, bx + 2, 76, 4, 2, win)
      // Lower recessed tall dark window + white balcony sill
      px(ctx, bx + 1, 86, 6, 17, win)
      px(ctx, bx + 2, 86, 4, 7, winMid)
      px(ctx, bx + 1, 94, 6, 2, stoneHi)
    }
  }
  drawWingBays(26, 4)
  drawWingBays(w - 64, 4)

  // 4. Symmetrical Left & Right Corner Pavilions with Verdigris Copper Dome Caps
  const drawCornerPavilion = (leftX: number) => {
    const pcx = leftX + 10
    // Copper-green pyramidal dome cap
    fillPixelPolygon(
      ctx,
      [
        [pcx, 51],
        [pcx + 10, 58],
        [pcx - 10, 58],
      ],
      outline,
    )
    fillPixelPolygon(
      ctx,
      [
        [pcx, 53],
        [pcx + 8, 58],
        [pcx - 8, 58],
      ],
      copperMid,
    )
    fillPixelPolygon(
      ctx,
      [
        [pcx, 53],
        [pcx - 1, 58],
        [pcx - 8, 58],
      ],
      copperHi,
    )
    // Pavilion body with white corner quoins & triangular white pediment
    px(ctx, leftX, 58, 20, 54, outline)
    px(ctx, leftX + 1, 59, 18, 52, brickHi)
    for (const by of [60, 66, 74, 84, 94, 105]) {
      px(ctx, leftX + 1, by, 18, by === 105 ? 6 : 2, stoneHi)
    }
    // White triangular Renaissance pediment
    fillPixelPolygon(
      ctx,
      [
        [pcx, 66],
        [pcx + 8, 73],
        [pcx - 8, 73],
      ],
      outline,
    )
    fillPixelPolygon(
      ctx,
      [
        [pcx, 68],
        [pcx + 6, 73],
        [pcx - 6, 73],
      ],
      stoneHi,
    )
    // Stacked pavilion windows + small white ground entrance portico
    px(ctx, pcx - 3, 76, 6, 6, win)
    px(ctx, pcx - 3, 86, 6, 6, win)
    px(ctx, pcx - 6, 98, 12, 13, outline)
    px(ctx, pcx - 5, 99, 10, 12, stoneHi)
    px(ctx, pcx - 3, 103, 6, 8, win)
  }
  drawCornerPavilion(4)
  drawCornerPavilion(w - 24)

  // 5. Twin Inner Flanking Pavilions & Grand Central Bay + White Pillared Entrance Portico
  for (const ix of [cx - 21, cx + 10]) {
    px(ctx, ix, 57, 11, 54, outline)
    px(ctx, ix + 1, 58, 9, 52, brickHi)
    for (const by of [59, 65, 73, 83, 94, 105]) {
      px(ctx, ix + 1, by, 9, by === 105 ? 5 : 2, stoneHi)
    }
    px(ctx, ix + 3, 76, 5, 6, win)
    px(ctx, ix + 3, 86, 5, 6, win)
  }

  // Central main bay under the tower with signature semicircular pediment arch
  px(ctx, cx - 10, 61, 20, 49, outline)
  px(ctx, cx - 9, 62, 18, 47, brickHi)
  for (const by of [62, 72, 83]) {
    px(ctx, cx - 9, by, 18, 2, stoneHi)
  }
  // Semicircular central arch emblem above entrance
  px(ctx, cx - 6, 65, 12, 7, stoneHi)
  px(ctx, cx - 4, 67, 8, 5, win)
  px(ctx, cx - 4, 75, 8, 7, win)

  // Protruding classical white stone entrance portico (車寄大門) + grand steps
  px(ctx, cx - 16, 90, 32, 20, outline)
  px(ctx, cx - 15, 91, 30, 18, stoneMid)
  px(ctx, cx - 15, 91, 30, 4, stoneHi)
  // Four crisp portico columns & arched dark entrance
  px(ctx, cx - 6, 96, 12, 13, outline)
  px(ctx, cx - 5, 97, 10, 12, win)
  px(ctx, cx - 4, 97, 8, 3, winMid)
  for (const colX of [cx - 14, cx - 9, cx + 6, cx + 11]) {
    px(ctx, colX, 95, 3, 14, stoneHi)
    px(ctx, colX + 2, 95, 1, 14, stoneShade)
  }

  // Wide low gray entrance terrace steps at bottom center
  px(ctx, cx - 46, 109, 92, 5, outline)
  px(ctx, cx - 45, 110, 90, 3, stoneMid)
  px(ctx, cx - 22, 107, 44, 7, outline)
  px(ctx, cx - 21, 108, 42, 5, stoneMid)
  px(ctx, cx - 20, 108, 40, 1, stoneHi)
  px(ctx, cx - 21, 110, 42, 1, stoneHi)

  return c
}

// ============================================================================
// 6. 像素輝達總部 (NVIDIA CONSTELLATION HQ) — Modeled on Reference Image! (172 x 92)
// ============================================================================

function buildNvidiaHQ(): HTMLCanvasElement {
  const w = 172
  const h = 92
  const [c, ctx] = createCanvas(w, h)
  const cx = 86

  const outline = '#18202C'
  const roofHi = '#F7FAFE'
  const roofMid = '#DCE5F0'
  const roofShade = '#B4C3D6'
  const roofSeam = '#6F8199'
  const blueRim = '#2E67C2'
  const glassDark = '#14232E'
  const glassMid = '#243C4F'
  const glassLight = '#476E8A'
  const mullion = '#7C9BB3'
  const nvGreen = '#76B900'
  const nvGlow = '#B8FF2C'

  // 1. Slanted panoramic dark-glass building body underneath cantilevered roof
  fillPixelPolygon(
    ctx,
    [
      [14, 42],
      [w - 14, 42],
      [w - 22, h],
      [22, h],
    ],
    outline,
  )
  fillPixelPolygon(
    ctx,
    [
      [16, 43],
      [w - 16, 43],
      [w - 23, h - 1],
      [23, h - 1],
    ],
    glassDark,
  )

  // Interior lit office floor levels & subtle reflections
  for (const fy of [54, 66, 78]) {
    px(ctx, 24, fy, w - 48, 3, glassMid)
    px(ctx, 28, fy + 1, w - 56, 1, glassLight)
  }

  // Diagonal architectural glass reflections (matching the crisp reference photo!)
  fillPixelPolygon(
    ctx,
    [
      [26, 46],
      [48, 46],
      [38, h - 2],
      [24, h - 2],
    ],
    glassMid,
  )
  fillPixelPolygon(
    ctx,
    [
      [w - 52, 46],
      [w - 24, 46],
      [w - 28, h - 2],
      [w - 46, h - 2],
    ],
    glassMid,
  )

  // Crisp vertical & angled glass curtain-wall mullions
  for (let i = 0; i < 15; i += 1) {
    const mx = 22 + i * 9
    drawPixelLine(ctx, mx, 44, mx + (i < 7 ? 3 : -3), h - 2, mullion, 1)
  }
  for (const hy of [52, 64, 76]) {
    px(ctx, 21, hy, w - 42, 1, '#5A788F')
  }

  // 2. Iconic wide faceted futuristic white spaceship roof!
  const roofOuter: Array<[number, number]> = [
    [28, 12],
    [cx, 4],
    [w - 28, 12],
    [w - 2, 26],
    [w - 6, 42],
    [cx, 49],
    [6, 42],
    [2, 26],
  ]
  fillPixelPolygon(ctx, roofOuter, outline)

  const roofInner: Array<[number, number]> = [
    [29, 13],
    [cx, 6],
    [w - 29, 13],
    [w - 4, 27],
    [w - 8, 40],
    [cx, 47],
    [8, 40],
    [4, 27],
  ]
  fillPixelPolygon(ctx, roofInner, roofMid)

  // Triangular origami-like white roof facet shading (matching Constellation's polyhedral geometry!)
  fillPixelPolygon(
    ctx,
    [
      [cx, 6],
      [w - 29, 13],
      [cx + 26, 23],
      [cx - 26, 23],
      [29, 13],
    ],
    roofHi,
  )
  fillPixelPolygon(
    ctx,
    [
      [4, 27],
      [29, 13],
      [52, 34],
      [8, 40],
    ],
    roofHi,
  )
  fillPixelPolygon(
    ctx,
    [
      [w - 4, 27],
      [w - 29, 13],
      [w - 52, 34],
      [w - 8, 40],
    ],
    roofShade,
  )
  fillPixelPolygon(
    ctx,
    [
      [52, 34],
      [w - 52, 34],
      [cx, 47],
    ],
    roofMid,
  )

  // Faceted triangular seam lines across the roof
  drawPixelLine(ctx, 29, 13, 52, 34, roofSeam, 1)
  drawPixelLine(ctx, 29, 13, cx - 22, 19, roofSeam, 1)
  drawPixelLine(ctx, 4, 27, 52, 34, roofSeam, 1)
  drawPixelLine(ctx, 8, 40, 52, 34, roofSeam, 1)
  drawPixelLine(ctx, cx, 6, cx - 22, 19, roofSeam, 1)
  drawPixelLine(ctx, cx, 6, cx + 22, 19, roofSeam, 1)
  drawPixelLine(ctx, w - 29, 13, w - 52, 34, roofSeam, 1)
  drawPixelLine(ctx, w - 29, 13, cx + 22, 19, roofSeam, 1)
  drawPixelLine(ctx, w - 4, 27, w - 52, 34, roofSeam, 1)
  drawPixelLine(ctx, w - 8, 40, w - 52, 34, roofSeam, 1)
  drawPixelLine(ctx, 52, 34, cx, 47, roofSeam, 1)
  drawPixelLine(ctx, w - 52, 34, cx, 47, roofSeam, 1)

  // Tiny skylight vents along upper roof ridges
  for (const [vx, vy] of [
    [48, 13],
    [62, 11],
    [76, 10],
    [94, 10],
    [108, 11],
    [122, 13],
  ]) {
    px(ctx, vx, vy, 3, 2, roofSeam)
  }

  // Sleek cobalt-blue trim along the overhanging roof rim (just like the reference image!)
  drawPixelLine(ctx, 6, 41, cx, 48, blueRim, 2)
  drawPixelLine(ctx, cx, 48, w - 6, 41, blueRim, 2)

  // 3. Central trapezoidal dark-glass atrium cutout with glowing NVIDIA logo + indoor trees!
  const cutoutOuter: Array<[number, number]> = [
    [cx - 22, 17],
    [cx + 22, 17],
    [cx + 38, 35],
    [cx - 38, 35],
  ]
  fillPixelPolygon(ctx, cutoutOuter, outline)

  const cutoutGlass: Array<[number, number]> = [
    [cx - 20, 19],
    [cx + 20, 19],
    [cx + 35, 34],
    [cx - 35, 34],
  ]
  fillPixelPolygon(ctx, cutoutGlass, '#102124')

  // Lush indoor atrium trees visible inside the skylight cutout
  px(ctx, cx - 28, 25, 7, 9, '#3A8A2A')
  px(ctx, cx - 26, 22, 5, 5, '#62B83E')
  px(ctx, cx + 21, 26, 8, 8, '#2D6E22')
  px(ctx, cx + 23, 24, 5, 5, '#4FA335')

  // Glowing NVIDIA green eye/spiral badge (left of wordmark)
  px(ctx, cx - 19, 22, 11, 9, nvGreen)
  px(ctx, cx - 18, 23, 9, 7, '#102124')
  px(ctx, cx - 17, 23, 8, 2, nvGreen)
  px(ctx, cx - 17, 25, 2, 4, nvGreen)
  px(ctx, cx - 15, 25, 5, 2, nvGlow)
  px(ctx, cx - 14, 27, 4, 2, nvGreen)
  px(ctx, cx - 11, 25, 2, 4, nvGreen)

  // Crisp pixel "NVIDIA" lettering in pure white
  drawMiniText(ctx, 'NVIDIA', cx - 5, 24, '#FFFFFF', 1)

  // 4. Front landscaped trees & green courtyard strip (matching reference photo!)
  const treeXs = [28, 42, 56, 72, 98, 114, 128, 142]
  for (const tx of treeXs) {
    px(ctx, tx, h - 10, 2, 9, '#3C2A1E')
    px(ctx, tx - 3, h - 17, 8, 8, '#1B3A1B')
    px(ctx, tx - 2, h - 16, 6, 6, '#3F962E')
    px(ctx, tx - 1, h - 15, 3, 3, '#72CC48')
  }
  // Lush terraced grass strip along bottom edge
  px(ctx, 14, h - 4, w - 28, 4, '#234A1C')
  px(ctx, 16, h - 3, w - 32, 3, '#4E9E32')
  px(ctx, 20, h - 3, w - 40, 1, '#84D64A')

  return c
}

// ============================================================================
// REPEATING TAIPEI URBAN CITYSCAPE & FAR MOUNTAINS
// ============================================================================

function buildFarMountainsTile(): HTMLCanvasElement {
  const w = 320
  const h = 90
  const [c, ctx] = createCanvas(w, h)

  // Soft Taipei basin mountains (Yangmingshan / Xiangshan silhouette)
  const ridge: Array<[number, number]> = [
    [0, h],
    [0, 56],
    [34, 34],
    [72, 42],
    [118, 22],
    [164, 38],
    [206, 26],
    [252, 46],
    [292, 30],
    [w, 56],
    [w, h],
  ]
  fillPixelPolygon(ctx, ridge, '#8FB3D4')

  // Lower closer foothills + distant muted Taipei towers
  const ridge2: Array<[number, number]> = [
    [0, h],
    [0, 68],
    [54, 48],
    [104, 58],
    [152, 44],
    [214, 56],
    [276, 46],
    [w, 68],
    [w, h],
  ]
  fillPixelPolygon(ctx, ridge2, '#7AA0C4')

  // Subtle distant skyline silhouettes along the foothills
  const silhouettes: Array<[number, number, number]> = [
    [12, 16, 28],
    [32, 12, 34],
    [68, 18, 24],
    [116, 14, 38],
    [136, 16, 28],
    [178, 20, 32],
    [224, 14, 36],
    [244, 18, 26],
    [284, 16, 30],
  ]
  for (const [bx, bw, bh] of silhouettes) {
    px(ctx, bx, h - bh, bw, bh, '#6C90B5')
    px(ctx, bx, h - bh, bw, 2, '#9BBBE0')
  }

  return c
}

function buildMidCityTile(): HTMLCanvasElement {
  const w = 360
  const h = 110
  const [c, ctx] = createCanvas(w, h)

  // Diverse Taipei urban buildings: apartments, glass offices, rooftop water towers!
  const buildings: Array<{ x: number; w: number; h: number; body: string; hi: string; win: string }> = [
    { x: 4, w: 30, h: 64, body: '#8D9FB5', hi: '#AEC0D6', win: '#DCEBF8' },
    { x: 38, w: 24, h: 48, body: '#B5A89C', hi: '#CFC2B6', win: '#4C6278' },
    { x: 66, w: 34, h: 82, body: '#6D8AA8', hi: '#8EADCC', win: '#C9E7FA' },
    { x: 104, w: 26, h: 54, body: '#A49AA6', hi: '#C2B8C4', win: '#4D5C70' },
    { x: 138, w: 32, h: 72, body: '#7D96AD', hi: '#9FB8CF', win: '#D7ECFA' },
    { x: 174, w: 24, h: 44, body: '#BEB2A2', hi: '#D6CABA', win: '#52657A' },
    { x: 206, w: 38, h: 88, body: '#6886A3', hi: '#89A8C7', win: '#CEE8FA' },
    { x: 248, w: 28, h: 58, body: '#9EA8B5', hi: '#BCC6D4', win: '#4B6075' },
    { x: 282, w: 34, h: 74, body: '#7A93AB', hi: '#9CB5CE', win: '#D8EEFC' },
    { x: 320, w: 34, h: 52, body: '#B2A496', hi: '#CDC0B2', win: '#4E6278' },
  ]

  for (const b of buildings) {
    const topY = h - b.h
    px(ctx, b.x - 1, topY - 1, b.w + 2, b.h + 1, '#3B4D63')
    px(ctx, b.x, topY, b.w, b.h, b.body)
    px(ctx, b.x, topY, 4, b.h, b.hi)
    px(ctx, b.x, topY, b.w, 2, b.hi)

    // Taipei rooftop steel water tank / rooftop penthouse detail
    if (b.h < 68) {
      px(ctx, b.x + 5, topY - 5, 5, 4, '#B8C4D4')
      px(ctx, b.x + 6, topY - 1, 1, 1, '#3B4D63')
      px(ctx, b.x + 8, topY - 1, 1, 1, '#3B4D63')
    } else {
      px(ctx, b.x + b.w / 2 - 5, topY - 5, 10, 4, b.body)
      px(ctx, b.x + b.w / 2, topY - 11, 1, 6, '#3B4D63')
    }

    // Crisp pixel windows
    for (let wy = topY + 6; wy < h - 8; wy += 7) {
      for (let wx = b.x + 4; wx < b.x + b.w - 5; wx += 6) {
        px(ctx, wx, wy, 3, 4, b.win)
      }
    }
  }

  return c
}

function buildCloudSprite(wide: boolean): HTMLCanvasElement {
  const w = wide ? 44 : 30
  const h = 16
  const [c, ctx] = createCanvas(w, h)
  const border = '#9DC4E6'
  const white = '#FFFFFF'
  const shade = '#E4F2FC'

  if (wide) {
    px(ctx, 10, 2, 16, 12, border)
    px(ctx, 4, 6, 36, 9, border)
    px(ctx, 22, 4, 14, 10, border)
    px(ctx, 11, 3, 14, 10, white)
    px(ctx, 5, 7, 34, 7, white)
    px(ctx, 23, 5, 12, 8, white)
    px(ctx, 6, 12, 32, 2, shade)
  } else {
    px(ctx, 8, 2, 14, 12, border)
    px(ctx, 3, 6, 24, 9, border)
    px(ctx, 9, 3, 12, 10, white)
    px(ctx, 4, 7, 22, 7, white)
    px(ctx, 5, 12, 20, 2, shade)
  }
  return c
}

export interface TaipeiBackdropBank {
  taipeiCityHall: HTMLCanvasElement
  taipei101: HTMLCanvasElement
  taipeiDome: HTMLCanvasElement
  sunYatSenHall: HTMLCanvasElement
  cksMemorialHall: HTMLCanvasElement
  presidentialOffice: HTMLCanvasElement
  nvidiaHQ: HTMLCanvasElement
  farMountains: HTMLCanvasElement
  midCity: HTMLCanvasElement
  cloudWide: HTMLCanvasElement
  cloudSmall: HTMLCanvasElement
}

let cachedBackdrop: TaipeiBackdropBank | null = null

export function getTaipeiBackdrop(): TaipeiBackdropBank {
  if (cachedBackdrop) return cachedBackdrop
  cachedBackdrop = {
    taipeiCityHall: buildTaipeiCityHall(),
    taipei101: buildTaipei101(),
    taipeiDome: buildTaipeiDome(),
    sunYatSenHall: buildSunYatSenHall(),
    cksMemorialHall: buildCKSMemorialHall(),
    presidentialOffice: buildPresidentialOffice(),
    nvidiaHQ: buildNvidiaHQ(),
    farMountains: buildFarMountainsTile(),
    midCity: buildMidCityTile(),
    cloudWide: buildCloudSprite(true),
    cloudSmall: buildCloudSprite(false),
  }
  return cachedBackdrop
}

/**
 * Renders the pixel Taipei daytime sky, clouds, distant Yangmingshan ridge,
 * parallax Taipei urban skyline, and the 6 iconic Taipei landmarks along 1-1:
 * Start: 台北市政府 → 台北 101 → 台北大巨蛋 (剪綵存檔點) → 國父紀念館 → 中正紀念堂 → 總統府
 */
export function drawTaipeiCityBackdrop(
  ctx: CanvasRenderingContext2D,
  backdrop: TaipeiBackdropBank,
  cameraX: number,
  groundY: number,
  animClock: number,
  viewWidth: number = VIEW_WIDTH,
): void {
  // 1. Crisp stepped pixel daytime Taipei sky
  const skyBands: Array<[number, number, string]> = [
    [0, 44, '#5AA9F0'],
    [44, 88, '#77BDF7'],
    [88, 134, '#9CD3FC'],
    [134, 176, '#C2E5FE'],
    [176, VIEW_HEIGHT, '#DFF1FF'],
  ]
  for (const [y0, y1, color] of skyBands) {
    ctx.fillStyle = color
    ctx.fillRect(0, y0, viewWidth, y1 - y0)
  }

  // Soft pixel clouds drifting gently with subtle parallax
  const cloudScroll = cameraX * 0.14 + animClock * 3.5
  const cloudPatternW = 260
  const cloudStart = -(((cloudScroll % cloudPatternW) + cloudPatternW) % cloudPatternW)
  for (let cx = cloudStart - cloudPatternW; cx < viewWidth + 60; cx += cloudPatternW) {
    ctx.drawImage(backdrop.cloudWide, Math.round(cx + 18), 32)
    ctx.drawImage(backdrop.cloudSmall, Math.round(cx + 112), 48)
    ctx.drawImage(backdrop.cloudWide, Math.round(cx + 186), 28)
  }

  // 2. Distant Taipei mountains + far skyline silhouette (parallax 0.22)
  const mtW = backdrop.farMountains.width
  const mtScroll = cameraX * 0.22
  const mtStart = -(((mtScroll % mtW) + mtW) % mtW)
  const mtY = groundY - backdrop.farMountains.height
  for (let x = mtStart; x < viewWidth; x += mtW) {
    ctx.drawImage(backdrop.farMountains, Math.round(x), mtY)
  }

  // 3. Continuous mid-ground pixel Taipei urban city buildings (parallax 0.42)
  const cityW = backdrop.midCity.width
  const cityScroll = cameraX * 0.42
  const cityStart = -(((cityScroll % cityW) + cityW) % cityW)
  const cityY = groundY - backdrop.midCity.height
  for (let x = cityStart; x < viewWidth; x += cityW) {
    ctx.drawImage(backdrop.midCity, Math.round(x), cityY)
  }

  // 4. Six Iconic Taipei Landmarks in parallax 0.65 along the 1-1 route!
  //    screenX = worldLandmarkX - cameraX * 0.65
  const landmarkParallax = 0.65
  const landmarks: Array<{ sprite: HTMLCanvasElement; x: number; label: string }> = [
    { sprite: backdrop.taipeiCityHall, x: 22, label: '台北市政府' },
    { sprite: backdrop.taipei101, x: 460, label: '台北101' },
    { sprite: backdrop.taipeiDome, x: 722, label: '台北大巨蛋' },
    { sprite: backdrop.sunYatSenHall, x: 1095, label: '國父紀念館' },
    { sprite: backdrop.cksMemorialHall, x: 1455, label: '中正紀念堂' },
    { sprite: backdrop.presidentialOffice, x: 1805, label: '總統府' },
  ]

  for (const lm of landmarks) {
    const sx = Math.round(lm.x - cameraX * landmarkParallax)
    if (sx + lm.sprite.width < -16 || sx > viewWidth + 16) continue
    const sy = groundY - lm.sprite.height
    ctx.drawImage(lm.sprite, sx, sy)
  }
}
