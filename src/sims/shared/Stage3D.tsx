import { useMemo } from 'react'
import * as THREE from 'three'
import { Grid } from '@react-three/drei'

/** Shared instrument-backdrop for 3D stages: dark void, starfield, floor grid, fog, light rig. */
export function StageBackdrop() {
  const starPositions = useMemo(() => {
    const count = 700
    const array = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const radius = 240 + Math.random() * 320
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      array[i * 3] = radius * Math.sin(phi) * Math.cos(theta)
      array[i * 3 + 1] = radius * Math.cos(phi)
      array[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta)
    }
    return array
  }, [])

  return (
    <>
      <color attach="background" args={['#08090b']} />
      <fog attach="fog" args={['#08090b', 160, 520]} />
      <ambientLight intensity={0.3} />
      <directionalLight position={[40, 70, 30]} intensity={0.45} color="#9fb4cc" />
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[starPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.9} color="#39424f" sizeAttenuation transparent opacity={0.7} />
      </points>
      <Grid
        args={[440, 440]}
        position={[0, -10, 0]}
        cellSize={5}
        cellThickness={0.55}
        cellColor="#1c222a"
        sectionSize={25}
        sectionThickness={1}
        sectionColor="#2b323c"
        fadeDistance={420}
        fadeStrength={1.5}
        infiniteGrid
      />
    </>
  )
}

/** Shared frame-rate-safe DPR clamp + renderer defaults for every 3D stage. */
export const STAGE_CAMERA = { fov: 46, near: 0.1, far: 900 } as const

export function createStageScene(gl: THREE.WebGLRenderer) {
  gl.toneMapping = THREE.ACESFilmicToneMapping
  gl.toneMappingExposure = 1.12
  gl.setClearColor(0x08090b, 1)
  return gl
}