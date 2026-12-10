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
// 1. 台北市政府 (TAIPEI CITY HALL) — Start Area Background (152 x 86)
// ============================================================================

function buildTaipeiCityHall(): HTMLCanvasElement {
  const w = 152
  const h = 86
  const [c, ctx] = createCanvas(w, h)
  const outline = '#242D3C'
  const wallLight = '#E4DFD5'
  const wallMid = '#CDC6B8'
  const wallDark = '#A49E90'
  const glass = '#3D5A73'
  const glassHi = '#6A8FAD'

  // Left & Right broad wings (雙十 / H-wing civic architecture)
  px(ctx, 4, 28, 144, 58, outline)
  px(ctx, 5, 29, 142, 57, wallMid)
  px(ctx, 5, 29, 142, 4, wallLight)

  // Wing parapet caps
  px(ctx, 4, 24, 38, 6, outline)
  px(ctx, 5, 25, 36, 4, wallLight)
  px(ctx, 110, 24, 38, 6, outline)
  px(ctx, 111, 25, 36, 4, wallLight)

  // Elevated central main hall block
  px(ctx, 38, 14, 76, 72, outline)
  px(ctx, 39, 15, 74, 71, wallLight)
  px(ctx, 42, 15, 68, 4, '#F4F0E8')

  // Rooftop mechanical crown & flagpole
  px(ctx, 56, 8, 40, 7, outline)
  px(ctx, 57, 9, 38, 5, wallMid)
  px(ctx, 75, 0, 2, 9, outline)
  px(ctx, 77, 1, 7, 4, '#D92B3A')
  px(ctx, 77, 1, 3, 2, '#0052B4')

  // Wing recessed window grids (left & right)
  for (let row = 0; row < 4; row += 1) {
    const wy = 35 + row * 10
    for (let col = 0; col < 5; col += 1) {
      px(ctx, 9 + col * 6, wy, 4, 6, glass)
      px(ctx, 9 + col * 6, wy, 2, 2, glassHi)
      px(ctx, 114 + col * 6, wy, 4, 6, glass)
      px(ctx, 114 + col * 6, wy, 2, 2, glassHi)
    }
  }

  // Central facade iconic vertical window ribs
  for (let row = 0; row < 4; row += 1) {
    const wy = 22 + row * 10
    for (let col = 0; col < 10; col += 1) {
      px(ctx, 44 + col * 6 + (col >= 5 ? 4 : 0), wy, 4, 6, glass)
      px(ctx, 44 + col * 6 + (col >= 5 ? 4 : 0), wy, 2, 2, glassHi)
    }
  }

  // Grand civic entrance colonnade & plaza steps
  px(ctx, 52, 64, 48, 22, outline)
  px(ctx, 53, 65, 46, 21, '#2B3647')
  // Pillars
  for (let i = 0; i < 5; i += 1) {
    px(ctx, 55 + i * 10, 66, 3, 20, wallLight)
  }
  // Golden/blue civic plaque above entrance
  px(ctx, 60, 60, 32, 5, outline)
  px(ctx, 61, 61, 30, 3, '#1C4E96')
  px(ctx, 65, 62, 22, 1, '#F6C84C')

  // Ground shadow base
  px(ctx, 4, 82, 144, 4, wallDark)

  return c
}

// ============================================================================
// 2. 台北 101 (TAIPEI 101) — Iconic 8-Tier Bamboo Pagoda Tower (72 x 186)
// ============================================================================

function buildTaipei101(): HTMLCanvasElement {
  const w = 72
  const h = 186
  const [c, ctx] = createCanvas(w, h)
  const cx = 36
  const outline = '#17303A'
  const glassDark = '#2D6C74'
  const glassMid = '#4FA5AB'
  const glassLight = '#85D4D6'
  const frame = '#1F4952'
  const gold = '#F2C94C'

  // Needle spire
  px(ctx, cx - 1, 2, 2, 24, outline)
  px(ctx, cx, 3, 1, 22, '#DCEFF2')
  // Pinnacle stepped crown
  px(ctx, cx - 4, 24, 8, 8, outline)
  px(ctx, cx - 3, 25, 6, 6, glassLight)
  px(ctx, cx - 7, 31, 14, 9, outline)
  px(ctx, cx - 6, 32, 12, 7, glassMid)
  px(ctx, cx - 5, 33, 4, 5, glassLight)

  // 8 iconic stacked inverted-trapezoid bamboo segments (pagoda modules)
  const tierHeight = 13
  const startY = 40
  for (let t = 0; t < 8; t += 1) {
    const ty = startY + t * tierHeight
    const topHalf = 15
    const botHalf = 11

    // Outer dark pixel outline
    fillPixelPolygon(
      ctx,
      [
        [cx - topHalf - 1, ty],
        [cx + topHalf + 1, ty],
        [cx + botHalf + 1, ty + tierHeight],
        [cx - botHalf - 1, ty + tierHeight],
      ],
      outline,
    )
    // Turquoise glass body
    fillPixelPolygon(
      ctx,
      [
        [cx - topHalf, ty + 1],
        [cx + topHalf, ty + 1],
        [cx + botHalf, ty + tierHeight - 1],
        [cx - botHalf, ty + tierHeight - 1],
      ],
      glassMid,
    )
    // Left sunlit sheen & right shadow
    fillPixelPolygon(
      ctx,
      [
        [cx - topHalf + 1, ty + 1],
        [cx - 3, ty + 1],
        [cx - 2, ty + tierHeight - 1],
        [cx - botHalf + 1, ty + tierHeight - 1],
      ],
      glassLight,
    )
    fillPixelPolygon(
      ctx,
      [
        [cx + 4, ty + 1],
        [cx + topHalf, ty + 1],
        [cx + botHalf, ty + tierHeight - 1],
        [cx + 3, ty + tierHeight - 1],
      ],
      glassDark,
    )

    // Horizontal window mullion lines
    px(ctx, cx - 12, ty + 4, 24, 1, frame)
    px(ctx, cx - 11, ty + 8, 22, 1, frame)

    // Upturned ruyi corner eaves
    px(ctx, cx - topHalf - 2, ty - 1, 3, 2, outline)
    px(ctx, cx + topHalf, ty - 1, 3, 2, outline)
    px(ctx, cx - topHalf - 1, ty, 2, 1, glassLight)
    px(ctx, cx + topHalf, ty, 2, 1, glassDark)

    // Iconic golden circular coin ornament near the bottom tier
    if (t === 7) {
      px(ctx, cx - 4, ty + 2, 8, 8, outline)
      px(ctx, cx - 3, ty + 3, 6, 6, gold)
      px(ctx, cx - 1, ty + 5, 2, 2, frame)
    }
  }

  // Tapered main lower shaft + shopping mall podium base
  const baseTop = startY + 8 * tierHeight // 144
  fillPixelPolygon(
    ctx,
    [
      [cx - 13, baseTop],
      [cx + 13, baseTop],
      [cx + 20, h],
      [cx - 20, h],
    ],
    outline,
  )
  fillPixelPolygon(
    ctx,
    [
      [cx - 12, baseTop + 1],
      [cx + 12, baseTop + 1],
      [cx + 19, h],
      [cx - 19, h],
    ],
    glassDark,
  )
  fillPixelPolygon(
    ctx,
    [
      [cx - 11, baseTop + 1],
      [cx - 1, baseTop + 1],
      [cx - 2, h],
      [cx - 17, h],
    ],
    glassMid,
  )
  for (let y = baseTop + 6; y < h - 4; y += 6) {
    px(ctx, cx - 14, y, 28, 1, '#98E2E4')
  }

  // Flanking podium wings
  px(ctx, 4, h - 22, 16, 22, outline)
  px(ctx, 5, h - 21, 14, 21, glassMid)
  px(ctx, w - 20, h - 22, 16, 22, outline)
  px(ctx, w - 19, h - 21, 14, 21, glassDark)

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
// 4. 中正紀念堂 (CHIANG KAI-SHEK MEMORIAL HALL) — Blue Octagonal Roof (136 x 110)
// ============================================================================

function buildCKSMemorialHall(): HTMLCanvasElement {
  const w = 136
  const h = 110
  const [c, ctx] = createCanvas(w, h)
  const cx = 68
  const outline = '#16243D'
  const blueDark = '#0A3370'
  const blueMid = '#1354B3'
  const blueBright = '#3C88EB'
  const blueRib = '#8CC2FF'
  const marble = '#F7F9FC'
  const marbleMid = '#DCE3EE'
  const marbleShade = '#B4C0D2'

  // Golden apex finial
  px(ctx, cx - 2, 2, 4, 7, outline)
  px(ctx, cx - 1, 3, 2, 5, '#F7C948')

  // Upper octagonal royal-blue pyramidal roof
  fillPixelPolygon(
    ctx,
    [
      [cx, 8],
      [cx + 36, 30],
      [cx - 36, 30],
    ],
    outline,
  )
  fillPixelPolygon(
    ctx,
    [
      [cx, 10],
      [cx + 33, 29],
      [cx - 33, 29],
    ],
    blueMid,
  )
  fillPixelPolygon(
    ctx,
    [
      [cx, 10],
      [cx - 8, 29],
      [cx - 33, 29],
    ],
    blueBright,
  )
  fillPixelPolygon(
    ctx,
    [
      [cx, 10],
      [cx + 33, 29],
      [cx + 10, 29],
    ],
    blueDark,
  )
  drawPixelLine(ctx, cx, 10, cx - 14, 29, blueRib, 1)
  drawPixelLine(ctx, cx, 10, cx + 14, 29, blueRib, 1)

  // Clerestory white band between upper & lower roof tiers
  px(ctx, cx - 28, 30, 56, 7, outline)
  px(ctx, cx - 27, 31, 54, 5, marble)
  px(ctx, cx - 27, 34, 54, 2, marbleMid)

  // Lower sweeping cobalt-blue eaves tier
  fillPixelPolygon(
    ctx,
    [
      [cx - 30, 36],
      [cx + 30, 36],
      [cx + 50, 52],
      [cx - 50, 52],
    ],
    outline,
  )
  fillPixelPolygon(
    ctx,
    [
      [cx - 29, 37],
      [cx + 29, 37],
      [cx + 47, 51],
      [cx - 47, 51],
    ],
    blueMid,
  )
  fillPixelPolygon(
    ctx,
    [
      [cx - 29, 37],
      [cx - 10, 37],
      [cx - 18, 51],
      [cx - 47, 51],
    ],
    blueBright,
  )
  fillPixelPolygon(
    ctx,
    [
      [cx + 12, 37],
      [cx + 29, 37],
      [cx + 47, 51],
      [cx + 20, 51],
    ],
    blueDark,
  )
  drawPixelLine(ctx, cx - 24, 37, cx - 42, 51, blueRib, 1)
  drawPixelLine(ctx, cx + 24, 37, cx + 42, 51, blueRib, 1)

  // Gleaming white marble main octagonal hall walls
  px(ctx, cx - 36, 52, 72, 34, outline)
  px(ctx, cx - 35, 53, 70, 33, marble)
  px(ctx, cx - 35, 53, 10, 33, marbleMid)
  px(ctx, cx + 25, 53, 10, 33, marbleMid)

  // Iconic dark ceremonial bronze doorway
  px(ctx, cx - 10, 62, 20, 24, outline)
  px(ctx, cx - 9, 63, 18, 23, '#233044')
  px(ctx, cx - 1, 63, 2, 23, '#4A5D7A')

  // Grand three-tiered white marble podium & 89-step stairway
  px(ctx, 14, 85, w - 28, 12, outline)
  px(ctx, 15, 86, w - 30, 11, marble)
  px(ctx, 15, 93, w - 30, 4, marbleMid)

  px(ctx, 4, 96, w - 8, 14, outline)
  px(ctx, 5, 97, w - 10, 13, marbleMid)
  px(ctx, 5, 97, w - 10, 2, marble)

  // Grand central white staircase with red/gold royal carpet stripe
  for (let s = 0; s < 11; s += 1) {
    const sy = 86 + s * 2
    const half = 16 + Math.floor(s * 1.2)
    px(ctx, cx - half, sy, half * 2, 1, marble)
    px(ctx, cx - half, sy + 1, half * 2, 1, marbleShade)
  }

  return c
}

// ============================================================================
// 5. 總統府 (PRESIDENTIAL OFFICE BUILDING) — Red Brick + White Bands (158 x 122)
// ============================================================================

function buildPresidentialOffice(): HTMLCanvasElement {
  const w = 158
  const h = 122
  const [c, ctx] = createCanvas(w, h)
  const cx = 79
  const outline = '#2A1816'
  const brick = '#C44333'
  const brickHi = '#DE5C48'
  const brickDark = '#8E2B20'
  const band = '#F5EFE4'
  const roof = '#3D4856'
  const roofHi = '#607085'
  const win = '#232B38'

  // Central iconic 60m spire flagpole + pyramidal slate tower roof
  px(ctx, cx - 1, 2, 2, 14, outline)
  px(ctx, cx + 1, 3, 8, 5, '#D92B3A')
  px(ctx, cx + 1, 3, 4, 2, '#0052B4')

  fillPixelPolygon(
    ctx,
    [
      [cx, 13],
      [cx + 11, 28],
      [cx - 11, 28],
    ],
    outline,
  )
  fillPixelPolygon(
    ctx,
    [
      [cx, 15],
      [cx + 9, 27],
      [cx - 9, 27],
    ],
    roof,
  )
  fillPixelPolygon(
    ctx,
    [
      [cx, 15],
      [cx - 1, 27],
      [cx - 9, 27],
    ],
    roofHi,
  )

  // Slender tall central red-brick tower with white stone bands
  px(ctx, cx - 11, 28, 22, 46, outline)
  px(ctx, cx - 10, 29, 20, 45, brick)
  px(ctx, cx - 10, 29, 5, 45, brickHi)
  px(ctx, cx + 6, 29, 4, 45, brickDark)

  // White horizontal stone bands on the central tower
  for (const by of [30, 38, 46, 54, 62]) {
    px(ctx, cx - 10, by, 20, 2, band)
  }
  // Tower arched observation windows & clock emblem
  px(ctx, cx - 6, 33, 3, 4, win)
  px(ctx, cx - 1, 33, 3, 4, win)
  px(ctx, cx + 4, 33, 3, 4, win)
  px(ctx, cx - 3, 41, 6, 4, band)
  px(ctx, cx - 2, 42, 4, 2, '#1C4E96')
  px(ctx, cx - 5, 49, 3, 4, win)
  px(ctx, cx + 2, 49, 3, 4, win)
  px(ctx, cx - 5, 57, 3, 4, win)
  px(ctx, cx + 2, 57, 3, 4, win)

  // Symmetrical left & right main palace wings (red brick + white stripes!)
  px(ctx, 6, 68, w - 12, 54, outline)
  px(ctx, 7, 69, w - 14, 53, brick)
  px(ctx, 7, 69, w - 14, 4, roof)
  px(ctx, 7, 73, w - 14, 2, band)

  // Classic horizontal white stone bands across the wings
  for (const by of [83, 95, 107, 118]) {
    px(ctx, 7, by, w - 14, 2, band)
  }

  // Left & right corner pavilions with Renaissance triangular gables
  for (const gx of [18, w - 18]) {
    fillPixelPolygon(
      ctx,
      [
        [gx, 56],
        [gx + 14, 69],
        [gx - 14, 69],
      ],
      outline,
    )
    fillPixelPolygon(
      ctx,
      [
        [gx, 58],
        [gx + 12, 68],
        [gx - 12, 68],
      ],
      roof,
    )
    px(ctx, gx - 11, 68, 22, 54, brickHi)
    for (const by of [73, 83, 95, 107, 118]) {
      px(ctx, gx - 11, by, 22, 2, band)
    }
  }

  // Central pediment gable & grand entrance portico
  fillPixelPolygon(
    ctx,
    [
      [cx, 58],
      [cx + 22, 72],
      [cx - 22, 72],
    ],
    outline,
  )
  fillPixelPolygon(
    ctx,
    [
      [cx, 60],
      [cx + 19, 71],
      [cx - 19, 71],
    ],
    band,
  )
  fillPixelPolygon(
    ctx,
    [
      [cx, 63],
      [cx + 14, 70],
      [cx - 14, 70],
    ],
    brick,
  )

  px(ctx, cx - 18, 72, 36, 50, outline)
  px(ctx, cx - 17, 73, 34, 49, brickHi)
  for (const by of [83, 95, 107]) {
    px(ctx, cx - 17, by, 34, 2, band)
  }
  // Entrance arched doorway
  px(ctx, cx - 8, 100, 16, 22, outline)
  px(ctx, cx - 7, 101, 14, 21, win)
  px(ctx, cx - 7, 101, 14, 3, band)

  // Arched Renaissance windows across both wings
  for (let row = 0; row < 3; row += 1) {
    const wy = 76 + row * 12
    for (let i = 0; i < 6; i += 1) {
      px(ctx, 13 + i * 7, wy, 4, 6, win)
      px(ctx, 13 + i * 7, wy, 4, 1, band)
      px(ctx, w - 17 - i * 7, wy, 4, 6, win)
      px(ctx, w - 17 - i * 7, wy, 4, 1, band)
    }
  }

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
