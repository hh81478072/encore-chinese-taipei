import { OrbitControls, Sparkles } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { CameraPreset } from '../../protocol/remoteProtocol'
import type { LotteryEntry, LotteryPhase, LotteryWinner } from '../../types/event'

interface LotteryMachine3DProps {
  entries: LotteryEntry[]
  phase: LotteryPhase
  activeWinner: LotteryWinner | null
  cameraPreset: CameraPreset
}

const CHAMBER_CENTER = new THREE.Vector3(0, 0.58, 0)
const CHAMBER_RADIUS = 2.08
const MAX_VISIBLE_BALLS = 60

interface BallPhysics {
  id: string
  pos: THREE.Vector3
  vel: THREE.Vector3
  rot: THREE.Euler
  angVel: THREE.Vector3
}

/**
 * Generates a glossy classic lotto ball CanvasTexture with two crisp white numbered medallions
 * on opposite sides of the equator so numbers stay readable from any angle.
 */
function createLottoBallTexture(ballNumber: number, color: string, nickname: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')

  if (ctx) {
    // Rich gradient base color
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height)
    grad.addColorStop(0, color)
    grad.addColorStop(0.55, color)
    grad.addColorStop(1, '#111827')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Subtle gloss highlight band near top
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)'
    ctx.fillRect(0, 14, canvas.width, 28)

    // Classic equatorial decorative stripe
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)'
    ctx.fillRect(0, 118, canvas.width, 20)

    const formattedNum = String(ballNumber).padStart(2, '0')
    const shortName = nickname.slice(0, 6)

    // Draw two white medallions at U = 0.25 and U = 0.75
    const centers = [128, 384]
    for (const cx of centers) {
      const cy = 128

      // Outer white circle
      ctx.beginPath()
      ctx.arc(cx, cy, 62, 0, Math.PI * 2)
      ctx.fillStyle = '#FAF8F2'
      ctx.fill()

      // Inner accent ring
      ctx.beginPath()
      ctx.arc(cx, cy, 54, 0, Math.PI * 2)
      ctx.strokeStyle = color
      ctx.lineWidth = 4
      ctx.stroke()

      // Crisp bold number
      ctx.fillStyle = '#0D1321'
      ctx.font = '900 54px "Space Grotesk", "Noto Sans TC", sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(formattedNum, cx, cy - 5)

      // Small nickname underline tag
      if (shortName) {
        ctx.fillStyle = '#334155'
        ctx.font = '700 17px "Noto Sans TC", sans-serif'
        ctx.fillText(shortName, cx, cy + 32)
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.needsUpdate = true
  return texture
}

function BallMesh({
  ballNumber,
  color,
  nickname,
  radius,
  meshRef,
}: {
  ballNumber: number
  color: string
  nickname: string
  radius: number
  meshRef: (mesh: THREE.Mesh | null) => void
}) {
  const texture = useMemo(
    () => createLottoBallTexture(ballNumber, color, nickname),
    [ballNumber, color, nickname],
  )

  useEffect(() => {
    return () => {
      texture.dispose()
    }
  }, [texture])

  return (
    <mesh ref={meshRef} castShadow receiveShadow>
      <sphereGeometry args={[radius, 28, 22]} />
      <meshPhysicalMaterial
        map={texture}
        roughness={0.16}
        metalness={0.08}
        clearcoat={0.95}
        clearcoatRoughness={0.08}
      />
    </mesh>
  )
}

function HeroWinnerBall({ winner }: { winner: LotteryWinner }) {
  const groupRef = useRef<THREE.Group>(null)
  const ballRef = useRef<THREE.Mesh>(null)
  const haloRef = useRef<THREE.Mesh>(null)
  const progressRef = useRef(0)

  const texture = useMemo(
    () => createLottoBallTexture(winner.ballNumber, winner.color, winner.nickname),
    [winner.ballNumber, winner.color, winner.nickname],
  )

  useEffect(() => {
    progressRef.current = 0
    return () => {
      texture.dispose()
    }
  }, [texture, winner.id])

  // Smooth chute curve from top valve of glass dome down to front winner pedestal
  const chuteCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 2.75, 0),
        new THREE.Vector3(0.45, 2.95, 1.35),
        new THREE.Vector3(0.55, 1.25, 2.55),
        new THREE.Vector3(0, -0.78, 2.85),
      ]),
    [],
  )

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    progressRef.current = Math.min(1, progressRef.current + dt * 1.08)
    // Ease out cubic
    const t = 1 - Math.pow(1 - progressRef.current, 3)

    if (groupRef.current) {
      const pos = chuteCurve.getPoint(t)
      const hover = progressRef.current >= 1 ? Math.sin(performance.now() * 0.0032) * 0.06 : 0
      groupRef.current.position.set(pos.x, pos.y + hover, pos.z)
      const scale = THREE.MathUtils.lerp(0.68, 1.48, t)
      groupRef.current.scale.setScalar(scale)
    }

    if (ballRef.current) {
      // Gently oscillate around the front medallion facing the camera
      const targetY = -Math.PI / 2 + Math.sin(performance.now() * 0.0014) * 0.42
      ballRef.current.rotation.y = THREE.MathUtils.lerp(ballRef.current.rotation.y, targetY, 0.08)
      ballRef.current.rotation.x = THREE.MathUtils.lerp(ballRef.current.rotation.x, 0.08, 0.08)
    }

    if (haloRef.current) {
      haloRef.current.rotation.z += dt * 1.4
    }
  })

  return (
    <group ref={groupRef}>
      <mesh ref={ballRef} castShadow>
        <sphereGeometry args={[0.42, 40, 32]} />
        <meshPhysicalMaterial
          map={texture}
          roughness={0.12}
          metalness={0.08}
          clearcoat={1}
          clearcoatRoughness={0.06}
        />
      </mesh>
      <mesh ref={haloRef} position={[0, -0.46, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.42, 0.58, 36]} />
        <meshBasicMaterial color="#F5A623" transparent opacity={0.82} side={THREE.DoubleSide} />
      </mesh>
      <pointLight color="#F5A623" intensity={5.2} distance={5} />
    </group>
  )
}

function CameraRig({ cameraPreset, phase }: { cameraPreset: CameraPreset; phase: LotteryPhase }) {
  const { camera } = useThree()
  const targetPos = useMemo(() => new THREE.Vector3(0, 1.25, 7.7), [])
  const targetLook = useMemo(() => new THREE.Vector3(0, 0.25, 0), [])

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    if (phase === 'revealing') {
      targetPos.set(0, 0.45, 6.2)
      targetLook.set(0, -0.35, 1.9)
    } else if (cameraPreset === 'close') {
      targetPos.set(0, 0.72, 5.25)
      targetLook.set(0, 0.55, 0)
    } else if (cameraPreset === 'aerial') {
      targetPos.set(0, 5.2, 4.9)
      targetLook.set(0, 0.25, 0)
    } else {
      targetPos.set(0, 1.25, 7.8)
      targetLook.set(0, 0.22, 0)
    }

    camera.position.lerp(targetPos, 1 - Math.exp(-dt * 3.8))
    camera.lookAt(targetLook)
  })

  return null
}

export function LotteryMachine3D({
  entries,
  phase,
  activeWinner,
  cameraPreset,
}: LotteryMachine3DProps) {
  const agitatorRef = useRef<THREE.Group>(null)
  const ledRingRef = useRef<THREE.MeshStandardMaterial>(null)
  const meshMapRef = useRef<Map<string, THREE.Mesh>>(new Map())
  const physicsMapRef = useRef<Map<string, BallPhysics>>(new Map())

  // Visible active balls inside the mixing chamber (exclude currently revealed winner ball)
  const visibleEntries = useMemo(() => {
    const active = entries.filter(
      (e) => e.status === 'active' && (!activeWinner || e.id !== activeWinner.entryId),
    )
    if (active.length <= MAX_VISIBLE_BALLS) return active
    return active.slice(0, MAX_VISIBLE_BALLS)
  }, [entries, activeWinner])

  const ballRadius = visibleEntries.length > 34 ? 0.23 : visibleEntries.length > 18 ? 0.27 : 0.31

  // Sync physics state whenever visibleEntries changes (new joins drop in from top!)
  useEffect(() => {
    const currentIds = new Set(visibleEntries.map((e) => e.id))
    const map = physicsMapRef.current

    for (const key of map.keys()) {
      if (!currentIds.has(key)) {
        map.delete(key)
      }
    }

    visibleEntries.forEach((entry, idx) => {
      if (!map.has(entry.id)) {
        const angle = (idx * 2.39996) % (Math.PI * 2)
        const radial = 0.35 + (idx % 5) * 0.26
        const dropY = 0.65 + (idx % 4) * 0.28
        map.set(entry.id, {
          id: entry.id,
          pos: new THREE.Vector3(
            Math.cos(angle) * radial,
            CHAMBER_CENTER.y + dropY,
            Math.sin(angle) * radial,
          ),
          vel: new THREE.Vector3((Math.random() - 0.5) * 1.4, -0.8, (Math.random() - 0.5) * 1.4),
          rot: new THREE.Euler(Math.random() * Math.PI, Math.random() * Math.PI, 0),
          angVel: new THREE.Vector3(
            (Math.random() - 0.5) * 2.5,
            (Math.random() - 0.5) * 2.5,
            (Math.random() - 0.5) * 2.5,
          ),
        })
      }
    })
  }, [visibleEntries])

  // Curved glass exit chute geometry
  const chuteGeometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 2.66, 0),
      new THREE.Vector3(0.45, 2.95, 1.35),
      new THREE.Vector3(0.55, 1.25, 2.55),
      new THREE.Vector3(0.15, -0.95, 2.85),
    ])
    return new THREE.TubeGeometry(curve, 36, 0.34, 16, false)
  }, [])

  useEffect(() => {
    return () => {
      chuteGeometry.dispose()
    }
  }, [chuteGeometry])

  // Real-time 3D air-jet tumbling & sphere-to-sphere collision physics
  const tempDiff = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.035)
    const elapsed = state.clock.elapsedTime
    const isSpinning = phase === 'spinning'

    // Rotate central agitator paddles
    if (agitatorRef.current) {
      agitatorRef.current.rotation.y += dt * (isSpinning ? 12.5 : 1.55)
    }

    // Pulse LED base ring
    if (ledRingRef.current) {
      if (isSpinning) {
        const pulse = 1.4 + Math.sin(elapsed * 22) * 0.9
        ledRingRef.current.emissive.set('#F5A623')
        ledRingRef.current.emissiveIntensity = pulse
      } else if (phase === 'revealing') {
        ledRingRef.current.emissive.set('#3CE3B4')
        ledRingRef.current.emissiveIntensity = 1.9 + Math.sin(elapsed * 10) * 0.6
      } else {
        ledRingRef.current.emissive.set('#1B76E3')
        ledRingRef.current.emissiveIntensity = 0.85 + Math.sin(elapsed * 2.4) * 0.25
      }
    }

    const bodies = Array.from(physicsMapRef.current.values())
    const maxDist = CHAMBER_RADIUS - ballRadius - 0.06
    const gravity = isSpinning ? -7.2 : -11.5

    // Step 1: Forces & integration
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i]
      b.vel.y += gravity * dt

      const rx = b.pos.x - CHAMBER_CENTER.x
      const ry = b.pos.y - CHAMBER_CENTER.y
      const rz = b.pos.z - CHAMBER_CENTER.z
      const horizDist = Math.hypot(rx, rz) + 0.0001

      if (isSpinning) {
        // Powerful upward center air-jet + tornado vortex swirl
        const jetPower = Math.max(0, 1 - horizDist / 1.45) * 34
        b.vel.y += (jetPower + (Math.random() - 0.32) * 14) * dt
        // Tangential vortex around Y axis
        const swirl = 14.5
        b.vel.x += (-rz / horizDist) * swirl * dt + (Math.random() - 0.5) * 9 * dt
        b.vel.z += (rx / horizDist) * swirl * dt + (Math.random() - 0.5) * 9 * dt
      } else if (ry < -0.75) {
        // Gentle agitator paddle push near the bottom of the dome
        const swirl = 3.2
        b.vel.x += (-rz / horizDist) * swirl * dt
        b.vel.z += (rx / horizDist) * swirl * dt
        if (horizDist < 0.7 && Math.random() < 0.04) {
          b.vel.y += 1.65
        }
      }

      // Air damping & speed clamp
      const damping = isSpinning ? 0.992 : 0.978
      b.vel.multiplyScalar(damping)
      const maxSpeed = isSpinning ? 10.5 : 4.2
      if (b.vel.lengthSq() > maxSpeed * maxSpeed) {
        b.vel.setLength(maxSpeed)
      }

      b.pos.addScaledVector(b.vel, dt)

      // Confine strictly inside glass sphere
      tempDiff.subVectors(b.pos, CHAMBER_CENTER)
      const dist = tempDiff.length()
      if (dist > maxDist) {
        tempDiff.divideScalar(dist || 1)
        b.pos.copy(CHAMBER_CENTER).addScaledVector(tempDiff, maxDist)
        const vn = b.vel.dot(tempDiff)
        if (vn > 0) {
          const restitution = isSpinning ? 0.78 : 0.45
          b.vel.addScaledVector(tempDiff, -(1 + restitution) * vn)
        }
      }

      // Spin rotation proportional to linear velocity
      const spinGain = isSpinning ? 2.4 : 1.15
      b.rot.x += (b.vel.z * spinGain + b.angVel.x * 0.2) * dt
      b.rot.y += (b.angVel.y * (isSpinning ? 1.8 : 0.45)) * dt
      b.rot.z -= (b.vel.x * spinGain) * dt
    }

    // Step 2: Ball-to-ball elastic collisions
    const minSep = ballRadius * 2.02
    const minSepSq = minSep * minSep
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i]
        const b = bodies[j]
        tempDiff.subVectors(b.pos, a.pos)
        const distSq = tempDiff.lengthSq()
        if (distSq > 0.00001 && distSq < minSepSq) {
          const dist = Math.sqrt(distSq)
          const overlap = (minSep - dist) * 0.5
          tempDiff.divideScalar(dist)
          a.pos.addScaledVector(tempDiff, -overlap)
          b.pos.addScaledVector(tempDiff, overlap)

          const relVel =
            (b.vel.x - a.vel.x) * tempDiff.x +
            (b.vel.y - a.vel.y) * tempDiff.y +
            (b.vel.z - a.vel.z) * tempDiff.z
          if (relVel < 0) {
            const impulse = -(1 + (isSpinning ? 0.65 : 0.35)) * relVel * 0.5
            a.vel.addScaledVector(tempDiff, -impulse)
            b.vel.addScaledVector(tempDiff, impulse)
          }
        }
      }
    }

    // Step 3: Commit transforms to Three.js meshes
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i]
      const mesh = meshMapRef.current.get(b.id)
      if (mesh) {
        mesh.position.copy(b.pos)
        mesh.rotation.copy(b.rot)
      }
    }
  })

  return (
    <>
      <color attach="background" args={['#071020']} />
      <fog attach="fog" args={['#071020', 11, 24]} />

      {/* Broadcast Studio Lighting */}
      <ambientLight intensity={0.75} color="#dbeafe" />
      <directionalLight
        position={[4.5, 8.5, 6.5]}
        intensity={1.9}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        color="#fff8eb"
      />
      <pointLight position={[-4.5, 3.5, 4]} intensity={2.2} color="#1b76e3" distance={14} />
      <pointLight position={[4.5, 2.8, -3]} intensity={1.8} color="#f5a623" distance={14} />
      <spotLight
        position={[0, 7.5, 3.2]}
        angle={0.48}
        penumbra={0.7}
        intensity={phase === 'spinning' ? 4.4 : 2.6}
        color={phase === 'revealing' ? '#fde68a' : '#ffffff'}
      />

      <Sparkles
        count={phase === 'spinning' ? 90 : 45}
        scale={[11, 7, 8]}
        size={phase === 'spinning' ? 3.5 : 2.1}
        speed={phase === 'spinning' ? 1.8 : 0.45}
        color={phase === 'revealing' ? '#F5A623' : '#93c5fd'}
      />

      <CameraRig cameraPreset={cameraPreset} phase={phase} />
      <OrbitControls
        enablePan={false}
        enableZoom={false}
        maxPolarAngle={Math.PI * 0.56}
        minPolarAngle={Math.PI * 0.2}
      />

      {/* Studio Floor Platform */}
      <group position={[0, -2.55, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[10, 64]} />
          <meshStandardMaterial color="#0b172c" roughness={0.42} metalness={0.35} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <ringGeometry args={[2.55, 2.7, 64]} />
          <meshBasicMaterial color="#0052B4" transparent opacity={0.55} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
          <ringGeometry args={[3.55, 3.64, 64]} />
          <meshBasicMaterial color="#F5A623" transparent opacity={0.35} />
        </mesh>
      </group>

      {/* Metallic Pedestal Base */}
      <group position={[0, -2.05, 0]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[1.65, 2.05, 0.82, 48]} />
          <meshStandardMaterial color="#17243b" roughness={0.28} metalness={0.76} />
        </mesh>
        {/* Glowing LED Status Ring */}
        <mesh position={[0, 0.34, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.68, 0.065, 16, 64]} />
          <meshStandardMaterial
            ref={ledRingRef}
            color="#38bdf8"
            emissive="#1B76E3"
            emissiveIntensity={0.9}
            roughness={0.2}
          />
        </mesh>
        {/* Gold Collar */}
        <mesh position={[0, 0.44, 0]}>
          <cylinderGeometry args={[1.38, 1.56, 0.14, 48]} />
          <meshStandardMaterial color="#eab308" roughness={0.22} metalness={0.86} />
        </mesh>
      </group>

      {/* Four Curved Golden Cradle Struts */}
      {[0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].map((angle) => (
        <mesh
          key={angle}
          position={[Math.cos(angle) * 1.48, -1.15, Math.sin(angle) * 1.48]}
          rotation={[0, -angle, 0.32]}
          castShadow
        >
          <boxGeometry args={[0.14, 1.35, 0.22]} />
          <meshStandardMaterial color="#d97706" roughness={0.25} metalness={0.84} />
        </mesh>
      ))}

      {/* Internal Rotating Agitator Paddles */}
      <group ref={agitatorRef} position={[0, -0.45, 0]}>
        {/* Vertical Air-Jet Column */}
        <mesh position={[0, -0.45, 0]}>
          <cylinderGeometry args={[0.14, 0.22, 1.3, 24]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.2} metalness={0.88} />
        </mesh>
        {/* 3 Angled Mixer Blades */}
        {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((angle) => (
          <group key={angle} rotation={[0, angle, 0]}>
            <mesh position={[0.68, -0.58, 0]} rotation={[0.42, 0, -0.22]}>
              <boxGeometry args={[1.15, 0.16, 0.08]} />
              <meshStandardMaterial color="#f5a623" roughness={0.22} metalness={0.82} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Active 3D Lotto Balls inside Chamber */}
      {visibleEntries.map((entry) => (
        <BallMesh
          key={entry.id}
          ballNumber={entry.ballNumber}
          color={entry.color}
          nickname={entry.nickname}
          radius={ballRadius}
          meshRef={(mesh) => {
            if (mesh) {
              meshMapRef.current.set(entry.id, mesh)
            } else {
              meshMapRef.current.delete(entry.id)
            }
          }}
        />
      ))}

      {/* Transparent Crystal Glass Mixing Sphere */}
      <group position={[CHAMBER_CENTER.x, CHAMBER_CENTER.y, CHAMBER_CENTER.z]}>
        <mesh renderOrder={2}>
          <sphereGeometry args={[CHAMBER_RADIUS, 48, 36]} />
          <meshPhysicalMaterial
            color="#e0f2fe"
            transparent
            opacity={0.14}
            roughness={0.05}
            metalness={0.08}
            clearcoat={1}
            clearcoatRoughness={0.04}
            depthWrite={false}
          />
        </mesh>

        {/* Equatorial Gold Broadcast Frame Ring */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[CHAMBER_RADIUS + 0.03, 0.045, 16, 72]} />
          <meshStandardMaterial color="#f5a623" roughness={0.22} metalness={0.88} />
        </mesh>

        {/* Top Exit Valve Crown */}
        <mesh position={[0, CHAMBER_RADIUS + 0.04, 0]}>
          <cylinderGeometry args={[0.42, 0.56, 0.34, 32]} />
          <meshStandardMaterial color="#eab308" roughness={0.2} metalness={0.88} />
        </mesh>
      </group>

      {/* Curved Transparent Exit Chute Tube */}
      <mesh geometry={chuteGeometry} renderOrder={3}>
        <meshPhysicalMaterial
          color="#bae6fd"
          transparent
          opacity={0.22}
          roughness={0.08}
          metalness={0.1}
          clearcoat={1}
          depthWrite={false}
        />
      </mesh>

      {/* Front Winner Display Pedestal */}
      <group position={[0, -1.52, 2.85]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.62, 0.78, 0.34, 32]} />
          <meshStandardMaterial color="#1e293b" roughness={0.25} metalness={0.82} />
        </mesh>
        <mesh position={[0, 0.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.6, 0.035, 12, 48]} />
          <meshStandardMaterial
            color="#f5a623"
            emissive="#f5a623"
            emissiveIntensity={phase === 'revealing' ? 1.8 : 0.45}
          />
        </mesh>
      </group>

      {/* Spotlighted Hero Winning Ball */}
      {phase === 'revealing' && activeWinner && <HeroWinnerBall winner={activeWinner} />}
    </>
  )
}
