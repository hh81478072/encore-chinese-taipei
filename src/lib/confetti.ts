interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  width: number
  height: number
  color: string
  rotation: number
  vRot: number
  alpha: number
  shape: 'ribbon' | 'rect' | 'sun'
}

// Strictly Red & Blue palette for ribbons & rectangles (white is reserved exclusively for the 12-ray sun)
const CONFETTI_COLORS = ['#D92B3A', '#0052B4', '#E0313F', '#1B76E3']

/**
 * Draws the 12-ray ROC National Flag White Sun (十二道光芒白日) strictly in pure white:
 * 12 sharp triangular rays ringing a separated solid white center disk.
 */
function drawWhiteFlagSun(ctx: CanvasRenderingContext2D, outerR: number): void {
  const innerRayR = outerR * 0.52
  const diskR = outerR * 0.41
  const halfAngle = (Math.PI / 12) * 0.84

  ctx.fillStyle = '#FFFFFF'
  ctx.shadowColor = 'rgba(0, 32, 96, 0.28)'
  ctx.shadowBlur = 3

  // 12 outer sharp rays
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12
    ctx.beginPath()
    ctx.moveTo(Math.cos(a) * outerR, Math.sin(a) * outerR)
    ctx.lineTo(Math.cos(a - halfAngle) * innerRayR, Math.sin(a - halfAngle) * innerRayR)
    ctx.lineTo(Math.cos(a + halfAngle) * innerRayR, Math.sin(a + halfAngle) * innerRayR)
    ctx.closePath()
    ctx.fill()
  }

  // Separated solid white inner sun disk
  ctx.beginPath()
  ctx.arc(0, 0, diskR, 0, Math.PI * 2)
  ctx.fill()
}

/**
 * 2D Canvas Encore Confetti controller.
 * Launches red & blue ribbons/rectangles plus pure-white 12-ray flag suns from both bottom corners.
 */
export class ConfettiCanvasController {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private particles: Particle[] = []
  private rafId: number | null = null
  private windX = 0

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    const context = canvas.getContext('2d')
    if (!context) {
      throw new Error('Could not acquire 2D context for confetti canvas')
    }
    this.ctx = context
    this.resize()
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const width = window.innerWidth
    const height = window.innerHeight
    this.canvas.width = Math.floor(width * dpr)
    this.canvas.height = Math.floor(height * dpr)
    this.canvas.style.width = `${width}px`
    this.canvas.style.height = `${height}px`
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  public setWind(windX: number): void {
    this.windX = Math.max(-0.45, Math.min(0.45, windX))
  }

  public burst(count = 120): void {
    const width = window.innerWidth
    const height = window.innerHeight

    for (let i = 0; i < count; i++) {
      const fromLeft = i % 2 === 0
      const startX = fromLeft ? width * 0.08 : width * 0.92
      const startY = height * 0.92
      const angle = fromLeft
        ? -Math.PI / 2 + (Math.random() * 0.72 + 0.14)
        : -Math.PI / 2 - (Math.random() * 0.72 + 0.14)
      const speed = 10 + Math.random() * 14
      const shapes: Particle['shape'][] = ['ribbon', 'rect', 'ribbon', 'rect', 'sun']
      const shape = shapes[i % shapes.length]

      this.particles.push({
        x: startX + (Math.random() - 0.5) * 40,
        y: startY + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - Math.random() * 4,
        width: shape === 'ribbon' ? 6 : 9,
        height: shape === 'ribbon' ? 22 : 12,
        // Flag sun particles are strictly pure white; ribbons & rects use red & blue
        color: shape === 'sun' ? '#FFFFFF' : CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * (shape === 'sun' ? 0.14 : 0.24),
        alpha: 1,
        shape,
      })
    }

    if (this.rafId === null) {
      this.animate()
    }
  }

  private animate = (): void => {
    const width = window.innerWidth
    const height = window.innerHeight
    this.ctx.clearRect(0, 0, width, height)

    const next: Particle[] = []
    for (const p of this.particles) {
      p.vx = p.vx * 0.985 + this.windX
      p.vy = p.vy * 0.988 + 0.34
      p.x += p.vx
      p.y += p.vy
      p.rotation += p.vRot
      if (p.y > height * 0.78) {
        p.alpha -= 0.018
      }

      if (p.alpha > 0.02 && p.y < height + 60) {
        this.ctx.save()
        this.ctx.translate(p.x, p.y)
        this.ctx.rotate(p.rotation)
        this.ctx.globalAlpha = p.alpha

        if (p.shape === 'sun') {
          drawWhiteFlagSun(this.ctx, 11)
        } else {
          this.ctx.fillStyle = p.color
          this.ctx.fillRect(-p.width / 2, -p.height / 2, p.width, p.height)
        }

        this.ctx.restore()
        next.push(p)
      }
    }

    this.particles = next
    this.windX *= 0.94

    if (this.particles.length > 0) {
      this.rafId = window.requestAnimationFrame(this.animate)
    } else {
      this.rafId = null
    }
  }

  public destroy(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
    this.particles = []
  }
}
