import { useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBox, useGLTF } from '@react-three/drei'
import { BAND, CUP, YOKE, type HeadphoneGeometries } from './geometry'
import type { HeadphoneMaterials } from './materials'

interface ModelProps {
  m: HeadphoneMaterials
  g: HeadphoneGeometries
}

function Cup({ side, m, g }: ModelProps & { side: 1 | -1 }) {
  // Lathe axis (+Y) points outward along X; the inner group makes the cup oval (taller than wide).
  return (
    <group position={[side * CUP.x, CUP.y, 0]} rotation={[0, 0, -side * (Math.PI / 2)]}>
      <group scale={[CUP.oval, 1, 1]}>
        <mesh geometry={g.cupShell} material={m.shell} />
        <mesh geometry={g.cap} material={m.cap} position={[0, 0.282, 0]} />
        <mesh geometry={g.groove} material={m.trim} position={[0, 0.284, 0]} rotation={[Math.PI / 2, 0, 0]} />
        <mesh
          geometry={g.cushion}
          material={m.cushion}
          position={[0, -0.065, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[1, 1, 0.7]}
        />
        <mesh geometry={g.fabric} material={m.fabric} position={[0, -0.03, 0]} rotation={[Math.PI / 2, 0, 0]} />
        {side === 1 && (
          <>
            {/* Controls on the lower rim, status LED at the front, USB-C port at the bottom. */}
            {[0.95, 1.3].map((phi) => (
              <mesh
                key={phi}
                geometry={g.button}
                material={m.cap}
                position={[Math.cos(phi) * 0.41, 0.13, Math.sin(phi) * 0.41]}
              />
            ))}
            <mesh geometry={g.led} material={m.led} position={[-0.18, 0.2, 0.37]} />
            <mesh geometry={g.port} material={m.trim} position={[0.412, 0.13, 0]} />
          </>
        )}
      </group>
    </group>
  )
}

function Side({ side, m, g }: ModelProps & { side: 1 | -1 }) {
  const yokeTop = CUP.y + YOKE.rz * YOKE.ovalY
  const stemTop = -0.1
  const stemLen = stemTop - yokeTop
  return (
    <>
      <RoundedBox
        args={[0.11, 0.21, 0.3]}
        radius={0.052}
        smoothness={5}
        position={[side * BAND.rx, 0, 0]}
        material={m.shell}
      />
      <mesh
        geometry={g.stem}
        material={m.metal}
        position={[side * YOKE.x, (stemTop + yokeTop) / 2, 0]}
        scale={[1, stemLen + 0.04, 1]}
      />
      <mesh geometry={g.collar} material={m.metal} position={[side * YOKE.x, yokeTop, 0]} />
      <mesh
        geometry={g.yoke}
        material={m.metal}
        position={[side * YOKE.x, CUP.y, 0]}
        rotation={[0, Math.PI / 2, 0]}
        scale={[1, YOKE.ovalY, 1.5]}
      />
      {[-1, 1].map((f) => (
        <mesh
          key={f}
          geometry={g.pivot}
          material={m.shell}
          position={[side * YOKE.x, CUP.y, f * (YOKE.rz - 0.015)]}
          rotation={[Math.PI / 2, 0, 0]}
        />
      ))}
      <Cup side={side} m={m} g={g} />
      {/* Wordmark on the outer cap, facing outward and reading upright from that side. */}
      <mesh
        geometry={g.logo}
        material={m.logo}
        position={[side * (CUP.x + 0.3145), CUP.y, 0]}
        rotation={[0, side * (Math.PI / 2), 0]}
      />
    </>
  )
}

export function ProceduralHeadphones({ m, g }: ModelProps) {
  return (
    // Visual centre of the model sits at y ≈ -0.1; lift it back to the origin.
    <group position={[0, 0.1, 0]}>
      <mesh geometry={g.band} material={m.shell} />
      <mesh geometry={g.bandPad} material={m.cushion} />
      <Side side={-1} m={m} g={g} />
      <Side side={1} m={m} g={g} />
    </group>
  )
}

/**
 * Optional: drop a real model at public/models/headphones.glb and it replaces
 * the procedural one. Meshes whose material name contains shell/body/paint,
 * cushion/pad/leather or metal pick up the colourway materials.
 */
export function GlbHeadphones({ url, m }: { url: string; m: HeadphoneMaterials }) {
  const { scene } = useGLTF(url)
  const model = useMemo(() => {
    const root = scene.clone(true)
    root.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      const name = (Array.isArray(mesh.material) ? mesh.material[0]?.name : mesh.material?.name) ?? ''
      if (/shell|body|paint|plastic/i.test(name)) mesh.material = m.shell
      else if (/cushion|pad|leather|foam/i.test(name)) mesh.material = m.cushion
      else if (/metal|steel|alu/i.test(name)) mesh.material = m.metal
    })
    // Fit to the same ~2.4-unit height as the procedural model, centred.
    const box = new THREE.Box3().setFromObject(root)
    const size = box.getSize(new THREE.Vector3())
    const centre = box.getCenter(new THREE.Vector3())
    const s = 2.4 / Math.max(size.y, size.x)
    root.scale.setScalar(s)
    root.position.copy(centre.multiplyScalar(-s))
    return root
  }, [scene, m])
  return <primitive object={model} />
}
