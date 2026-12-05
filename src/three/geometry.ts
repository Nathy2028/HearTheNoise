/**
 * Procedural headphone geometry, built only from three.js primitives and two
 * small helpers (a swept band and lathe profiles). Units are arbitrary; the
 * whole model is ~2.4 tall.
 */
import * as THREE from 'three'

export const BAND = { rx: 0.95, ry: 1.05, cy: 0.04 }
export const CUP = { x: 0.795, y: -0.85, oval: 1.15 }
export const YOKE = { x: 0.95, rz: 0.47, ovalY: 1.18 }

interface BandOptions {
  rx: number
  ry: number
  cy: number
  a0: number
  a1: number
  /** Size along Z (front-to-back). */
  width: number
  /** Size along the band's outward normal. */
  thickness: number
  /** Superellipse exponent of the cross-section: 2 = ellipse, higher = squarer. */
  exponent?: number
  /** Pinch both ends closed (for the pad under the band). */
  taper?: boolean
  segments?: number
  profileSegments?: number
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Sweep a rounded-rectangle (superellipse) profile along an elliptical arc in the XY plane. */
export function sweptBand(o: BandOptions): THREE.BufferGeometry {
  const { exponent = 4, segments = 180, profileSegments = 48 } = o
  const P = profileSegments
  const positions: number[] = []
  const indices: number[] = []
  const e = 2 / exponent

  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const a = o.a0 + (o.a1 - o.a0) * t
    const px = o.rx * Math.cos(a)
    const py = o.cy + o.ry * Math.sin(a)
    // Outward normal of the ellipse.
    let nx = Math.cos(a) / o.rx
    let ny = Math.sin(a) / o.ry
    const len = Math.hypot(nx, ny)
    nx /= len
    ny /= len

    const k = o.taper ? smoothstep(0, 0.12, t) * smoothstep(1, 0.88, t) : 1
    const half = (o.thickness / 2) * Math.sqrt(k)
    const halfW = (o.width / 2) * (o.taper ? 0.75 + 0.25 * k : 1)

    for (let j = 0; j < P; j++) {
      const th = (j / P) * Math.PI * 2
      const c = Math.cos(th)
      const s = Math.sin(th)
      const u = Math.sign(c) * Math.abs(c) ** e * half
      const v = Math.sign(s) * Math.abs(s) ** e * halfW
      positions.push(px + nx * u, py + ny * u, v)
    }
  }

  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < P; j++) {
      const a = i * P + j
      const b = (i + 1) * P + j
      const c = (i + 1) * P + ((j + 1) % P)
      const d = i * P + ((j + 1) % P)
      indices.push(a, b, d, b, c, d)
    }
  }

  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

const lathe = (pts: [number, number][], segments = 96) =>
  new THREE.LatheGeometry(
    pts.map(([r, h]) => new THREE.Vector2(r, h)),
    segments,
  )

/**
 * Ear-cup shell. Profile runs from the open inner face (h = 0) over the
 * rounded rim to the centre of the outer face. Axis = +Y (outward).
 */
export function cupShell() {
  return lathe([
    [0.3, 0.0],
    [0.36, 0.0],
    [0.39, 0.004],
    [0.405, 0.025],
    [0.412, 0.06],
    [0.414, 0.12],
    [0.412, 0.18],
    [0.405, 0.212],
    [0.39, 0.24],
    [0.365, 0.262],
    [0.33, 0.278],
    [0.28, 0.289],
    [0.2, 0.296],
    [0.1, 0.299],
    [0.0, 0.3],
  ])
}

/** Slightly domed outer cap that sits proud of the shell. */
export function cupCap() {
  return lathe([
    [0.316, 0.0],
    [0.319, 0.008],
    [0.317, 0.018],
    [0.306, 0.025],
    [0.2, 0.029],
    [0.0, 0.03],
  ])
}

export function buildGeometries() {
  return {
    band: sweptBand({ ...BAND, a0: 0, a1: Math.PI, width: 0.27, thickness: 0.062 }),
    bandPad: sweptBand({
      rx: BAND.rx - 0.07,
      ry: BAND.ry - 0.07,
      cy: BAND.cy,
      a0: 0.3,
      a1: Math.PI - 0.3,
      width: 0.19,
      thickness: 0.07,
      exponent: 3,
      taper: true,
    }),
    cupShell: cupShell(),
    cap: cupCap(),
    groove: new THREE.TorusGeometry(0.32, 0.007, 12, 128),
    cushion: new THREE.TorusGeometry(0.3, 0.1, 32, 128),
    fabric: new THREE.CircleGeometry(0.215, 64),
    yoke: new THREE.TorusGeometry(YOKE.rz, 0.026, 24, 128, Math.PI),
    pivot: new THREE.CapsuleGeometry(0.045, 0.03, 8, 24),
    collar: new THREE.CylinderGeometry(0.042, 0.042, 0.06, 32),
    stem: new THREE.CylinderGeometry(0.024, 0.024, 1, 24),
    button: new THREE.CapsuleGeometry(0.015, 0.05, 6, 16),
    port: new THREE.BoxGeometry(0.012, 0.022, 0.075),
    led: new THREE.SphereGeometry(0.011, 16, 16),
    logo: new THREE.PlaneGeometry(0.3, 0.075),
  }
}

export type HeadphoneGeometries = ReturnType<typeof buildGeometries>
