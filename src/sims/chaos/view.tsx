import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { SimViewProps } from '../types'
import type { ChaosSim } from './sim'
import { FIXED_DT, useSimVersion } from '../shared/loop'
import { StageBackdrop } from '../shared/Stage3D'

type Rapier = typeof import('@dimforge/rapier3d-compat')

let rapierPromise: Promise<Rapier> | null = null
const loadRapier = () => (rapierPromise ??= import('@dimforge/rapier3d-compat').then((R) => R.init().then(() => R)))

const MAX_DEBRIS = 64
const TRAIL_POINTS = 48

const FAR = 1e5

function DebrisField({ sim, running }: { sim: ChaosSim; running: boolean }) {
  useSimVersion(sim)
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const trailRef = useRef<THREE.Points>(null)
  const worldRef = useRef<{ world: Rapier['World']['prototype']; bodies: any[] } | null>(null)
  const accumulator = useRef(0)
  const trailHeads = useRef(new Int32Array(MAX_DEBRIS))

  const trailData = useMemo(() => new THREE.Matrix4(), [])
  const trailPositions = useMemo(() => {
    const array = new Float32Array(MAX_DEBRIS * TRAIL_POINTS * 3)
    for (let i = 0; i < array.length; i += 3) {
      array[i] = FAR
      array[i + 1] = FAR
      array[i + 2] = FAR
    }
    return array
  }, [])

  // Build the physics world for the current debris set. Everything it allocates is freed on unmount.
  // Rebuilt whenever the debris set is respawned (generation).
  const generation = sim.generation
  useEffect(() => {
    let disposed = false
    let world: Rapier['World']['prototype'] | null = null
    let rapier: Rapier | null = null

    loadRapier().then((R) => {
      if (disposed) return
      rapier = R
      world = new R.World({ x: 0, y: 0, z: 0 })
      world.timestep = FIXED_DT

      const bodies: any[] = []
      for (const body of sim.debris) {
        const half = body.size / 2
        const desc = R.RigidBodyDesc.dynamic()
          .setTranslation(body.x, body.y, body.z)
          .setLinvel(body.vx, body.vy, body.vz)
          .setLinearDamping(0.05)
          .setAngularDamping(0.12)
          .setCcdEnabled(true)
        const rigid = world.createRigidBody(desc)
        const colliderDesc = R.ColliderDesc.cuboid(half, half, half)
          .setRestitution(sim.params.restitution)
          .setFriction(0.7)
        world.createCollider(colliderDesc, rigid)
        bodies.push(rigid)
      }
      worldRef.current = { world, bodies }
    })

    return () => {
      disposed = true
      if (world) world.free()
      if (rapier) rapier = null
      worldRef.current = null
    }
  }, [sim, generation])

  const statesRef = useRef<Array<{ x: number; y: number; z: number; vx: number; vy: number; vz: number }>>([])

  useFrame((_, delta) => {
    const sim2 = sim // keep naming clear in minified builds
    void sim2
    const count = sim.debris.length
    const held = worldRef.current
    if (!held || count === 0) return
    const { world, bodies } = held

    // live parameter sync — sandbox changes take effect without a rebuild
    world.gravity.x = 0
    world.gravity.y = 0
    world.gravity.z = 0

    if (running) {
      accumulator.current += Math.min(delta, 0.25) * sim.params.timeScale
      let steps = 0
      while (accumulator.current >= FIXED_DT && steps < 8) {
        for (let i = 0; i < count && i < bodies.length; i++) {
          const rigid = bodies[i]
          const source = sim.debris[i]
          const [ax, ay, az] = sim.fieldAccel(source.x, source.y, source.z)
          rigid.resetForces(true)
          const mass = rigid.mass()
          rigid.addForce({ x: ax * mass, y: ay * mass, z: az * mass }, true)
        }
        world.step()

        statesRef.current.length = 0
        for (let i = 0; i < count && i < bodies.length; i++) {
          const t = bodies[i].translation()
          const v = bodies[i].linvel()
          statesRef.current.push({ x: t.x, y: t.y, z: t.z, vx: v.x, vy: v.y, vz: v.z })
        }
        sim.syncFromPhysics(statesRef.current, FIXED_DT)
        accumulator.current -= FIXED_DT
        steps++
      }
      if (steps >= 8) accumulator.current = 0
    }

    // render instance transforms from live state
    const matrix = trailData
    const color = new THREE.Color()
    for (let i = 0; i < MAX_DEBRIS; i++) {
      const body = sim.debris[i]
      if (meshRef.current) {
        if (body) {
          matrix.makeScale(body.size, body.size, body.size)
          matrix.setPosition(body.x, body.y, body.z)
          meshRef.current.setMatrixAt(i, matrix)
          color.setHSL(0.55 + (i % 5) * 0.02, 0.45, 0.55)
          meshRef.current.setColorAt(i, color)
        } else {
          matrix.makeScale(0, 0, 0)
          meshRef.current.setMatrixAt(i, matrix)
        }
      }
    }
    if (meshRef.current) {
      meshRef.current.instanceMatrix.needsUpdate = true
      if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true
    }

    // one trail point per debris per frame
    for (let i = 0; i < count; i++) {
      const body = sim.debris[i]
      const slot = i * TRAIL_POINTS + trailHeads.current[i]
      trailPositions[slot * 3] = body.x
      trailPositions[slot * 3 + 1] = body.y
      trailPositions[slot * 3 + 2] = body.z
      trailHeads.current[i] = (trailHeads.current[i] + 1) % TRAIL_POINTS
    }
    if (trailRef.current) {
      const geometry = trailRef.current.geometry
      geometry.attributes.position.needsUpdate = true
    }
  })

  return (
    <>
      <instancedMesh ref={meshRef} args={[undefined, undefined, MAX_DEBRIS]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.4} metalness={0.25} />
      </instancedMesh>
      <points ref={trailRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[trailPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.25} color="#7f9ab5" transparent opacity={0.55} sizeAttenuation />
      </points>
    </>
  )
}

function Attractor({ sim }: { sim: ChaosSim }) {
  const mesh = useRef<THREE.Mesh>(null)
  const light = useRef<THREE.PointLight>(null)

  useFrame(() => {
    const reverse = sim.params.gravity < 0
    const pulse = 1 + Math.sin(sim.time * 1.4) * 0.04
    if (mesh.current) {
      mesh.current.scale.setScalar(pulse)
      const material = mesh.current.material as THREE.MeshStandardMaterial
      material.color.set(reverse ? '#3fc39b' : '#f0a63c')
      material.emissive.set(reverse ? '#1f6f5c' : '#f0a63c')
      material.emissiveIntensity = reverse ? 1.4 : 2.2
    }
    if (light.current) light.current.color.set(reverse ? '#3fc39b' : '#ffbe6b')
  })

  const radius = Math.cbrt(Math.max(sim.params.attractorMass, 0.001)) * 1.1

  return (
    <group>
      <mesh ref={mesh}>
        <sphereGeometry args={[radius, 32, 32]} />
        <meshStandardMaterial color="#f0a63c" emissive="#f0a63c" emissiveIntensity={2.2} roughness={0.35} />
      </mesh>
      <pointLight ref={light} intensity={90} distance={200} decay={2} />
    </group>
  )
}

function Scene({ sim, running }: { sim: ChaosSim; running: boolean }) {
  const { camera } = useThree()

  useEffect(() => {
    camera.position.set(0, 34, 82)
    camera.lookAt(0, 0, 0)
  }, [camera])

  return (
    <>
      <StageBackdrop />
      <Attractor sim={sim} />
      <DebrisField sim={sim} running={running} />
      <OrbitControls enableDamping dampingFactor={0.08} minDistance={8} maxDistance={260} />
    </>
  )
}

export default function ChaosView({ sim, running }: SimViewProps) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ fov: 46, near: 0.1, far: 900 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
    >
      <Scene sim={sim as ChaosSim} running={running} />
    </Canvas>
  )
}