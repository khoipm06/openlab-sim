import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Grid, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { SimViewProps } from '../types'
import { FIXED_DT, useSimVersion } from '../shared/loop'
import { StageBackdrop } from '../shared/Stage3D'
import type { Block, BlockKind, WorkbenchSim } from './sim'

type Rapier = typeof import('@dimforge/rapier3d-compat')
let rapierPromise: Promise<Rapier> | null = null
const loadRapier = () => (rapierPromise ??= import('@dimforge/rapier3d-compat').then((R) => R.init().then(() => R)))

const K_COULOMB = 18
const RAMP_THICKNESS = 0.5
const ANCHOR_RADIUS = 0.35
const COLORS: Record<BlockKind, string> = { ball: '#7f9ab5', box: '#3fc39b', ramp: '#f0a63c', charge: '#e0704f', anchor: '#98a2b0' }

interface BodyEntry {
  id: string
  kind: BlockKind
  body: any
  mesh: THREE.Mesh
  charge: number
}

const disposeMesh = (mesh: THREE.Mesh) => {
  mesh.geometry.dispose()
  const material = mesh.material as THREE.Material | THREE.Material[]
  if (Array.isArray(material)) material.forEach((entry) => entry.dispose())
  else material.dispose()
}

const rampHeight = (block: Block) => {
  const angle = (block.props.angle * Math.PI) / 180
  return Math.abs(Math.sin(angle)) * Math.abs(block.props.length) / 2 + Math.abs(Math.cos(angle)) * RAMP_THICKNESS / 2
}

/** One Rapier body plus its visual twin; the mesh mirrors the body every frame. */
function buildBlock(R: Rapier, world: Rapier['World']['prototype'], block: Block, sim: WorkbenchSim) {
  const p = block.props
  const angle = (p.angle * Math.PI) / 180
  const quat = { x: 0, y: 0, z: Math.sin(angle / 2), w: Math.cos(angle / 2) }
  const isBox = block.kind === 'box'
  const isRamp = block.kind === 'ramp'
  const isAnchor = block.kind === 'anchor'
  const radius = Math.abs(p.radius)
  const size = [Math.abs(p.sx), Math.abs(p.sy), Math.abs(p.sz)]

  let body: any
  if (isRamp || isAnchor) {
    body = world.createRigidBody(
      R.RigidBodyDesc.fixed().setTranslation(p.x, isRamp ? rampHeight(block) : p.y, p.z).setRotation(quat),
    )
    world.createCollider(isRamp ? R.ColliderDesc.cuboid(Math.abs(p.length) / 2, RAMP_THICKNESS / 2, 2).setFriction(p.friction) : R.ColliderDesc.ball(ANCHOR_RADIUS), body)
  } else {
    const live = sim.velocityOf(block)
    body = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(p.x, p.y, p.z)
        .setLinvel(p.vx ?? live[0], p.vy ?? live[1], p.vz ?? live[2])
        .setCcdEnabled(true),
    )
    const shape = isBox ? R.ColliderDesc.cuboid(size[0] / 2, size[1] / 2, size[2] / 2) : R.ColliderDesc.ball(radius)
    world.createCollider(shape.setMass(p.mass).setRestitution(p.restitution ?? 0.4), body)
  }

  const geometry = isRamp
    ? new THREE.BoxGeometry(Math.abs(p.length), RAMP_THICKNESS, 4)
    : isBox
      ? new THREE.BoxGeometry(size[0], size[1], size[2])
      : new THREE.SphereGeometry(isAnchor ? ANCHOR_RADIUS : radius, 28, 20)
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      color: COLORS[block.kind],
      roughness: 0.4,
      metalness: 0.2,
      emissive: block.kind === 'charge' ? COLORS.charge : '#000000',
      emissiveIntensity: block.kind === 'charge' ? 0.35 : 0,
    }),
  )
  if (isRamp) mesh.quaternion.set(quat.x, quat.y, quat.z, quat.w)
  return { body, mesh }
}

/** Coulomb repulsion/attraction: F = k·q₁q₂/r² along the connecting line. */
function applyCoulomb(charges: BodyEntry[]) {
  for (let i = 0; i < charges.length; i++) {
    for (let j = i + 1; j < charges.length; j++) {
      const [a, b] = [charges[i], charges[j]]
      const pa = a.body.translation()
      const pb = b.body.translation()
      const dx = pa.x - pb.x
      const dy = pa.y - pb.y
      const dz = pa.z - pb.z
      const r2 = dx * dx + dy * dy + dz * dz
      if (r2 < 1e-9) continue
      const r = Math.sqrt(r2)
      const force = (K_COULOMB * a.charge * b.charge) / r2
      a.body.addForce({ x: (force * dx) / r, y: (force * dy) / r, z: (force * dz) / r }, true)
      b.body.addForce({ x: (-force * dx) / r, y: (-force * dy) / r, z: (-force * dz) / r }, true)
    }
  }
}

function WorkbenchScene({
  sim,
  running,
  pendingKind,
  onPlace,
  onSelect,
}: {
  sim: WorkbenchSim
  running: boolean
  pendingKind: BlockKind | null
  onPlace: (x: number, z: number) => void
  onSelect: (id: string | null) => void
}) {
  const groupRef = useRef<THREE.Group>(null)
  const worldRef = useRef<{ world: Rapier['World']['prototype']; bodies: BodyEntry[] } | null>(null)
  const accumulator = useRef(0)
  const { camera } = useThree()

  useEffect(() => {
    camera.position.set(0, 24, 42)
    camera.lookAt(0, 0, 0)
  }, [camera])

  // Rebuild Rapier bodies whenever the scene changes; everything is freed on cleanup.
  const sceneVersion = sim.sceneVersion
  useEffect(() => {
    let disposed = false
    let world: Rapier['World']['prototype'] | null = null
    const group = groupRef.current
    if (!group) return

    loadRapier().then((R) => {
      if (disposed) return
      world = new R.World({ x: 0, y: 0, z: 0 })
      world.timestep = FIXED_DT
      const groundBody = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(0, -0.25, 0))
      world.createCollider(R.ColliderDesc.cuboid(150, 0.25, 150).setFriction(0.8), groundBody)

      const bodies: BodyEntry[] = []
      for (const block of sim.blocks) {
        const { body, mesh } = buildBlock(R, world, block, sim)
        mesh.userData.blockId = block.id
        group.add(mesh)
        bodies.push({ id: block.id, kind: block.kind, body, mesh, charge: block.props.charge ?? 0 })
      }
      worldRef.current = { world, bodies }
    })

    return () => {
      disposed = true
      if (world) world.free()
      worldRef.current = null
      for (const child of [...group.children]) {
        disposeMesh(child as THREE.Mesh)
        group.remove(child)
      }
    }
  }, [sim, sceneVersion])

  useFrame((_, delta) => {
    const held = worldRef.current
    if (!held) return
    const { world, bodies } = held

    // Live field + damping sync, read from the core on every frame.
    world.gravity.x = sim.params.gx
    world.gravity.y = sim.params.gy
    world.gravity.z = sim.params.gz
    for (const entry of bodies) {
      if (entry.kind === 'ramp' || entry.kind === 'anchor') continue
      entry.body.setLinearDamping(sim.params.drag)
      entry.body.setAngularDamping(sim.params.drag)
    }

    if (running) {
      const charges = bodies.filter((entry) => entry.kind === 'charge')
      accumulator.current += Math.min(delta, 0.25) * sim.params.timeScale
      let steps = 0
      while (accumulator.current >= FIXED_DT && steps < 8) {
        applyCoulomb(charges)
        world.step()
        const states = bodies.map((entry) => {
          const t = entry.body.translation()
          const v = entry.body.linvel()
          return { id: entry.id, x: t.x, y: t.y, z: t.z, vx: v.x, vy: v.y, vz: v.z }
        })
        sim.syncFromPhysics(states, FIXED_DT)
        accumulator.current -= FIXED_DT
        steps++
      }
      if (steps >= 8) accumulator.current = 0
    }

    for (const entry of bodies) {
      const t = entry.body.translation()
      const r = entry.body.rotation()
      entry.mesh.position.set(t.x, t.y, t.z)
      entry.mesh.quaternion.set(r.x, r.y, r.z, r.w)
    }
  })

  const { ground, plane } = useMemo(() => {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ color: '#11151b', roughness: 0.95 }))
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -0.02
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))
    plane.rotation.x = -Math.PI / 2
    return { ground, plane }
  }, [])

  useEffect(
    () => () => {
      disposeMesh(ground)
      disposeMesh(plane)
    },
    [ground, plane],
  )

  return (
    <>
      <StageBackdrop />
      <Grid args={[200, 200]} position={[0, 0.01, 0]} cellSize={2} cellThickness={0.4} cellColor="#20262e" sectionSize={10} sectionThickness={0.8} sectionColor="#303845" fadeDistance={160} infiniteGrid />
      <primitive object={ground} />
      <primitive
        object={plane}
        onPointerDown={(event: ThreeEvent<PointerEvent>) => {
          event.stopPropagation()
          if (pendingKind) onPlace(event.point.x, event.point.z)
          else onSelect(null)
        }}
      />
      <group
        ref={groupRef}
        onPointerDown={(event: ThreeEvent<PointerEvent>) => {
          const id = event.object.userData.blockId as string | undefined
          if (!id || pendingKind) return
          event.stopPropagation()
          onSelect(id)
        }}
      />
      <OrbitControls enableDamping dampingFactor={0.08} minDistance={6} maxDistance={140} />
    </>
  )
}

/** Free-text number input: any finite value is accepted, nothing is clamped. */
function NumberField({ id, value, onWrite }: { id: string; value: number; onWrite: (value: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  useEffect(() => setDraft((current) => (current === null ? String(value) : current)), [value])

  return (
    <input
      id={id}
      type="number"
      step="any"
      className="mono-value w-28 rounded border border-line bg-raised px-1.5 py-1 text-right text-ink"
      value={draft ?? String(value)}
      onFocus={() => setDraft(String(value))}
      onBlur={() => setDraft(null)}
      onChange={(event) => {
        const text = event.target.value
        setDraft(text)
        const parsed = Number(text)
        if (text.trim() !== '' && Number.isFinite(parsed)) onWrite(parsed)
      }}
    />
  )
}

function PropertyEditor({ sim, selectedId }: { sim: WorkbenchSim; selectedId: string }) {
  useSimVersion(sim)
  const block = sim.blocks.find((candidate) => candidate.id === selectedId)
  if (!block) return null
  const write = (key: string, value: number) => {
    if (Number.isFinite(value)) sim.update(block.id, key, value)
  }

  return (
    <div className="absolute left-3 top-3 flex max-h-[calc(100%-1.5rem)] w-60 flex-col gap-2 overflow-y-auto rounded-md border border-line bg-panel/90 p-2.5">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[0.6875rem] uppercase tracking-wide text-ink-faint">{block.kind} properties</h2>
        <button type="button" className="control-button" onClick={() => sim.remove(block.id)}>
          Remove
        </button>
      </div>
      <div className="flex flex-col gap-1.5">
        {Object.entries(block.props).map(([key, value]) => (
          <div key={key} className="flex items-center justify-between gap-2">
            <label htmlFor={`wb-${block.id}-${key}`} className="text-xs text-ink-soft">
              {key}
            </label>
            <NumberField id={`wb-${block.id}-${key}`} value={value} onWrite={(next) => write(key, next)} />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-1 border-t border-line pt-2">
        {(['x', 'z'] as const).map((key) => (
          <label key={key} className="flex flex-col gap-0.5 text-xs text-ink-soft">
            <span>position {key}</span>
            <input
              type="range"
              className="control-slider"
              min={-150}
              max={150}
              step={0.5}
              value={block.props[key]}
              onChange={(event) => write(key, Number(event.target.value))}
            />
          </label>
        ))}
      </div>
    </div>
  )
}

const PALETTE: { kind: BlockKind; label: string }[] = [
  { kind: 'ball', label: 'Ball' },
  { kind: 'box', label: 'Box' },
  { kind: 'ramp', label: 'Ramp / Static slab' },
  { kind: 'charge', label: 'Charge' },
]

export default function WorkbenchView({ sim, running }: SimViewProps) {
  const workbench = sim as WorkbenchSim
  const [pendingKind, setPendingKind] = useState<BlockKind | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const place = (x: number, z: number) => {
    if (!pendingKind) return
    setSelectedId(workbench.place(pendingKind, x, z))
  }

  return (
    <div className="relative h-full w-full">
      <Canvas dpr={[1, 2]} camera={{ fov: 46, near: 0.1, far: 900 }} gl={{ antialias: true, powerPreference: 'high-performance' }}>
        <WorkbenchScene sim={workbench} running={running} pendingKind={pendingKind} onPlace={place} onSelect={setSelectedId} />
      </Canvas>

      {selectedId ? <PropertyEditor sim={workbench} selectedId={selectedId} /> : null}

      <div className="absolute bottom-3 left-3 flex flex-col gap-1.5 rounded-md border border-line bg-panel/90 p-2">
        <span className="text-[0.6875rem] uppercase tracking-wide text-ink-faint">Build</span>
        <div className="flex flex-wrap gap-1.5">
          {PALETTE.map((entry) => (
            <button
              key={entry.kind}
              type="button"
              className={`control-button ${pendingKind === entry.kind ? 'border-accent text-accent' : ''}`}
              aria-pressed={pendingKind === entry.kind}
              onClick={() => setPendingKind(pendingKind === entry.kind ? null : entry.kind)}
            >
              {entry.label}
            </button>
          ))}
          <button type="button" className="control-button" onClick={() => workbench.clear()}>
            Clear scene
          </button>
        </div>
        {pendingKind ? <span className="text-[0.6875rem] text-ink-faint">Click the ground to place a {pendingKind}.</span> : null}
      </div>
    </div>
  )
}