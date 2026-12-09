import { Canvas } from '@react-three/fiber'
import type { CameraPreset } from '../../protocol/remoteProtocol'
import type { LotteryEntry, LotteryPhase, LotteryWinner } from '../../types/event'
import { LotteryMachine3D } from './LotteryMachine3D'

interface LotteryCanvas3DProps {
  entries: LotteryEntry[]
  phase: LotteryPhase
  activeWinner: LotteryWinner | null
  cameraPreset: CameraPreset
}

export default function LotteryCanvas3D({
  entries,
  phase,
  activeWinner,
  cameraPreset,
}: LotteryCanvas3DProps) {
  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 1.25, 7.8], fov: 44 }}>
      <LotteryMachine3D
        entries={entries}
        phase={phase}
        activeWinner={activeWinner}
        cameraPreset={cameraPreset}
      />
    </Canvas>
  )
}
