import { useEffect, useMemo, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { SimInstance, SimViewProps } from '../types'
import { useSimLoop, useSimVersion } from '../shared/loop'
import { StageBackdrop } from '../shared/Stage3D'
import { ELEMENTS } from './data'
import type { MoleculesSim } from './sim'

/** Sandbox-only actions that are not expressible as numeric parameters. */
export function ExtraControls({ sim, sandbox }: { sim: SimInstance; sandbox: boolean }) {
  const molecules = sim as MoleculesSim
  if (!sandbox) return null
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[0.6875rem] uppercase tracking-wide text-ink-faint">Sandbox actions</span>
      <div className="grid grid-cols-2 gap-1.5">
        <button type="button" className="control-button" onClick={() => molecules.addHydrogen()}>
          Add H
        </button>
        <button type="button" className="control-button" onClick={() => molecules.stripBonds()}>
          Strip bonds
        </button>
        <button type="button" className="control-button col-span-2" onClick={() => molecules.scramble()}>
          Scramble positions
        </button>
      </div>
    </div>
  )
}

function AtomMesh({ sim, index }: { sim: MoleculesSim; index: number }) {
  const version = useSimVersion(sim)
  const atom = sim.atoms[index]
  void version
  if (!atom) return null
  const element = ELEMENTS[atom.element] ?? ELEMENTS.C
  const spaceFilling = sim.params.spaceFilling === 1
  const radius = spaceFilling ? element.radius * 2.6 : element.radius

  return (
    <mesh position={[atom.x, atom.y, atom.z]}>
      <sphereGeometry args={[radius, 32, 32]} />
      <meshStandardMaterial
        color={element.color}
        roughness={spaceFilling ? 0.9 : 0.35}
        metalness={spaceFilling ? 0 : 0.15}
        transparent={spaceFilling}
        opacity={spaceFilling ? 0.82 : 1}
      />
    </mesh>
  )
}

/** Lone-pair lobes drawn opposite the bonds of heavy atoms. */
function LonePairs({ sim, index }: { sim: MoleculesSim; index: number }) {
  useSimVersion(sim)
  const atom = sim.atoms[index]
  if (!atom || atom.lonePairs === 0 || sim.params.showLonePairs !== 1) return null

  const dirs: THREE.Vector3[] = []
  for (const bond of sim.bonds) {
    const otherId = bond.a === atom.id ? bond.b : bond.b === atom.id ? bond.a : -1
    if (otherId < 0) continue
    const other = sim.atoms[otherId]
    if (!other) continue
    dirs.push(new THREE.Vector3(other.x - atom.x, other.y - atom.y, other.z - atom.z).normalize())
  }
  if (dirs.length === 0) return null

  const opposite = new THREE.Vector3()
  for (const dir of dirs) opposite.sub(dir)
  if (dirs.length > 1) opposite.add(dirs[0].clone().cross(dirs[1]).multiplyScalar(0.6))
  if (opposite.lengthSq() < 1e-6) return null
  opposite.normalize()

  const element = ELEMENTS[atom.element] ?? ELEMENTS.C

  return (
    <group position={[atom.x, atom.y, atom.z]}>
      {Array.from({ length: atom.lonePairs }, (_, pairIndex) => {
        const angle = (pairIndex - (atom.lonePairs - 1) / 2) * 0.9
        const direction = opposite.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), angle)
        const offset = element.radius + 0.34
        return (
          <mesh key={pairIndex} position={[direction.x * offset, direction.y * offset, direction.z * offset]}>
            <sphereGeometry args={[0.11, 12, 12]} />
            <meshStandardMaterial color="#39424f" emissive="#39424f" emissiveIntensity={0.4} />
          </mesh>
        )
      })}
    </group>
  )
}

function BondCylinder({ sim, bondIndex }: { sim: MoleculesSim; bondIndex: number }) {
  const object = useMemo(() => {
    const geometry = new THREE.CylinderGeometry(0.09, 0.09, 1, 12)
    geometry.translate(0, 0.5, 0)
    const material = new THREE.MeshStandardMaterial({ color: '#5a6572', roughness: 0.5, metalness: 0.3 })
    return new THREE.Mesh(geometry, material)
  }, [])

  useEffect(
    () => () => {
      object.geometry.dispose()
      object.material.dispose()
    },
    [object],
  )

  useFrame(() => {
    const bond = sim.bonds[bondIndex]
    const a = sim.atoms[bond?.a ?? -1]
    const b = sim.atoms[bond?.b ?? -1]
    if (!bond || !a || !b) {
      object.visible = false
      return
    }
    object.visible = true
    const from = new THREE.Vector3(a.x, a.y, a.z)
    const to = new THREE.Vector3(b.x, b.y, b.z)
    const direction = to.clone().sub(from)
    object.position.copy(from)
    object.scale.set(1, direction.length() * sim.params.bondScale, 1)
    object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize())
  })

  return <primitive object={object} />
}

function Scene({ sim }: { sim: MoleculesSim }) {
  useSimVersion(sim)
  const { camera } = useThree()

  useEffect(() => {
    camera.position.set(0, 1.6, 6.4)
    camera.lookAt(0, 0, 0)
  }, [camera])

  return (
    <>
      <StageBackdrop />
      {sim.bonds.map((_, index) => (
        <BondCylinder key={index} sim={sim} bondIndex={index} />
      ))}
      {sim.atoms.map((atom, index) => (
        <AtomMesh key={atom.id} sim={sim} index={index} />
      ))}
      {sim.atoms.map((atom, index) => (
        <LonePairs key={`lp-${atom.id}`} sim={sim} index={index} />
      ))}
      <OrbitControls enableDamping dampingFactor={0.08} minDistance={2.4} maxDistance={24} />
    </>
  )
}

function AngleReadout({ sim }: { sim: MoleculesSim }) {
  const [formula, setFormula] = useState('')
  const angles = sim.referenceAngles()
  const primary = angles[0]

  useEffect(() => {
    if (!primary) return
    let cancelled = false
    import('katex').then((katex) => {
      if (cancelled) return
      setFormula(
        katex.renderToString(`\\theta\\;${primary.label.replace('–', '-')} = ${primary.expected.toFixed(1)}^\\circ`, {
          throwOnError: false,
        }),
      )
    })
    return () => {
      cancelled = true
    }
  }, [primary])

  if (!primary) return null

  return (
    <div className="absolute left-3 top-3 flex flex-col gap-1.5">
      <div
        className="mono-value rounded-md border border-line bg-panel/90 px-2.5 py-1.5 text-ink"
        dangerouslySetInnerHTML={{ __html: formula }}
      />
      <div className="mono-value rounded-md border border-line bg-panel/90 px-2.5 py-1 text-ink-soft">
        measured {primary.measured.toFixed(1)}°
      </div>
    </div>
  )
}

export default function MoleculesView({ sim, sandbox }: SimViewProps) {
  const molecules = sim as MoleculesSim
  useSimLoop(molecules)

  return (
    <div className="relative h-full w-full">
      <Canvas
        dpr={[1, 2]}
        camera={{ fov: 46, near: 0.1, far: 900 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <Scene sim={molecules} />
      </Canvas>
      <AngleReadout sim={molecules} />
      {sandbox ? (
        <div className="absolute bottom-3 left-3 rounded-md border border-line bg-panel/90 px-2.5 py-1.5 text-[0.6875rem] uppercase tracking-wide text-warn">
          unlimited mode — bonds can be stripped, atoms can be over-coordinated
        </div>
      ) : null}
    </div>
  )
}
