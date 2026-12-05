import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { SimViewProps } from '../types'
import type { OrbitsSim } from './sim'

const TRAIL_CAPACITY = 400

function Starfield() {
  const positions = useMemo(() => {
    const count = 900
    const array = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const radius = 260 + Math.random() * 340
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      array[i * 3] = radius * Math.sin(phi) * Math.cos(theta)
      array[i * 3 + 1] = radius * Math.cos(phi)
      array[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta)
    }
    return array
  }, [])

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.9} color="#3d4756" sizeAttenuation transparent opacity={0.75} />
    </points>
  )
}

/** One body plus its fading trail, driven straight from simulation state. */
function Body({ sim, index }: { sim: OrbitsSim; index: number }) {
  const group = useRef<THREE.Group>(null)
  const buffer = useMemo(() => new Float32Array(TRAIL_CAPACITY * 3), [])
  const lineObject = useMemo(() => {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(buffer, 3))
    geometry.setDrawRange(0, 0)
    const material = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.5 })
    return new THREE.Line(geometry, material)
  }, [buffer])

  useEffect(
    () => () => {
      lineObject.geometry.dispose()
      lineObject.material.dispose()
    },
    [lineObject],
  )

  useFrame(() => {
    const body = sim.bodies[index]
    if (!body || !group.current) return
    group.current.position.set(body.x, body.y, body.z)

    const trail = body.trail
    trail.writeOrdered(buffer)
    lineObject.geometry.setDrawRange(0, Math.min(trail.length, TRAIL_CAPACITY))
    lineObject.geometry.attributes.position.needsUpdate = true
    lineObject.geometry.computeBoundingSphere()
    lineObject.material.color.setHSL(body.hue, 0.75, 0.62)
  })

  const body = sim.bodies[index]
  const color = body ? new THREE.Color().setHSL(body.hue, 0.8, 0.62) : new THREE.Color('#888')
  const radius = body?.isProjectile ? 0.55 : 0.45

  return (
    <group ref={group}>
      <mesh>
        <sphereGeometry args={[radius, 20, 20]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.55} roughness={0.35} />
      </mesh>
      <primitive object={lineObject} />
    </group>
  )
}

function CentralMass({ sim }: { sim: OrbitsSim }) {
  const mesh = useRef<THREE.Mesh>(null)
  const light = useRef<THREE.PointLight>(null)

  useFrame((_, delta) => {
    const pulse = 1 + Math.sin(sim.time * 1.6) * 0.03
    if (mesh.current) mesh.current.scale.setScalar(pulse)
    if (light.current) light.current.intensity = 60 * pulse
  })

  return (
    <group>
      <mesh ref={mesh}>
        <sphereGeometry args={[2.6, 40, 40]} />
        <meshStandardMaterial color="#f0a63c" emissive="#f0a63c" emissiveIntensity={2.4} roughness={0.4} />
      </mesh>
      <pointLight ref={light} color="#ffbe6b" intensity={60} distance={120} decay={2} />
    </group>
  )
}

function LaunchPad({ sim }: { sim: OrbitsSim }) {
  const group = useRef<THREE.Group>(null)

  useFrame(() => {
    if (!group.current) return
    group.current.rotation.y = (sim.params.launchAngle * Math.PI) / 180
  })

  const angle = (sim.params.launchAngle * Math.PI) / 180
  const length = 4 + sim.params.launchSpeed * 0.12

  return (
    <group position={[12, 0, 0]}>
      <mesh position={[0, -0.4, 0]}>
        <cylinderGeometry args={[1.1, 1.4, 0.8, 24]} />
        <meshStandardMaterial color="#2a3038" roughness={0.7} metalness={0.35} />
      </mesh>
      <group ref={group}>
        <mesh position={[0, length / 2, 0]}>
          <boxGeometry args={[0.28, length, 0.28]} />
          <meshStandardMaterial color="#7f9ab5" emissive="#3d5568" emissiveIntensity={0.6} roughness={0.5} />
        </mesh>
        <mesh position={[0, length + 0.5, 0]}>
          <coneGeometry args={[0.5, 1.2, 16]} />
          <meshStandardMaterial color="#f0a63c" emissive="#f0a63c" emissiveIntensity={1.1} roughness={0.4} />
        </mesh>
      </group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.5, 1.7, 32]} />
        <meshBasicMaterial color="#2b323c" side={THREE.DoubleSide} />
      </mesh>
      <group rotation={[0, 0, 0]}>
        <mesh position={[Math.cos(angle) * 3, Math.sin(angle) * 3, 0]}>
          <sphereGeometry args={[0.18, 12, 12]} />
          <meshBasicMaterial color="#3fc39b" />
        </mesh>
      </group>
    </group>
  )
}

function Scene({ sim }: { sim: OrbitsSim }) {
  const { camera } = useThree()

  useEffect(() => {
    camera.position.set(0, 46, 92)
    camera.lookAt(0, 0, 0)
  }, [camera])

  return (
    <>
      <color attach="background" args={['#08090b']} />
      <fog attach="fog" args={['#08090b', 140, 420]} />
      <ambientLight intensity={0.32} />
      <directionalLight position={[40, 60, 30]} intensity={0.5} color="#9fb4cc" />
      <Starfield />
      <CentralMass sim={sim} />
      <LaunchPad sim={sim} />
      {sim.bodies.map((body, index) => (
        <Body key={body.id} sim={sim} index={index} />
      ))}
      <gridHelper args={[400, 40, '#1d222a', '#141820']} position={[0, -8, 0]} />
      <OrbitControls enableDamping dampingFactor={0.08} minDistance={12} maxDistance={420} />
    </>
  )
}

export default function OrbitsView({ sim }: SimViewProps) {
  const orbits = sim as OrbitsSim

  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ fov: 48, near: 0.1, far: 900 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
    >
      <Scene sim={orbits} />
    </Canvas>
  )
}
