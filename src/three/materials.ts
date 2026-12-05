import * as THREE from 'three'
import type { Colorway } from './colorways'

/** "STATIC" wordmark drawn to a canvas; redrawn once the webfont is ready. */
function wordmarkTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  const font = '600 150px "Space Grotesk Variable", system-ui, sans-serif'
  const draw = () => {
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#ffffff'
    ctx.font = font
    ctx.letterSpacing = '42px'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('STATIC', canvas.width / 2 + 21, canvas.height / 2 + 6)
    tex.needsUpdate = true
  }
  draw()
  document.fonts?.load(font).then(draw).catch(() => {})
  return tex
}

export function createMaterials(c: Colorway) {
  return {
    // Tone-on-tone print: white glyphs tinted by the colourway.
    logo: new THREE.MeshStandardMaterial({
      color: c.logo,
      map: wordmarkTexture(),
      transparent: true,
      roughness: 0.3,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
    // Soft-touch matte plastic: high roughness, a whisper of clearcoat.
    shell: new THREE.MeshPhysicalMaterial({
      color: c.shell,
      roughness: 0.58,
      metalness: 0,
      clearcoat: 0.25,
      clearcoatRoughness: 0.5,
    }),
    cap: new THREE.MeshPhysicalMaterial({
      color: c.cap,
      roughness: 0.42,
      clearcoat: 0.4,
      clearcoatRoughness: 0.35,
    }),
    // Protein-leather cushions: sheen gives the soft falloff at grazing angles.
    cushion: new THREE.MeshPhysicalMaterial({
      color: c.cushion,
      roughness: 0.82,
      sheen: 0.8,
      sheenRoughness: 0.45,
      sheenColor: new THREE.Color(c.cushionSheen),
    }),
    metal: new THREE.MeshStandardMaterial({ color: c.metal, metalness: 1, roughness: 0.3 }),
    trim: new THREE.MeshStandardMaterial({ color: '#050606', roughness: 0.6 }),
    fabric: new THREE.MeshStandardMaterial({ color: '#0d1010', roughness: 1 }),
    led: new THREE.MeshBasicMaterial({ color: '#5fb8a8', toneMapped: false }),
  }
}

export type HeadphoneMaterials = ReturnType<typeof createMaterials>

/** The colour-carrying channels, so a colourway change can crossfade them. */
export function colourTargets(c: Colorway) {
  return {
    shell: new THREE.Color(c.shell),
    cap: new THREE.Color(c.cap),
    cushion: new THREE.Color(c.cushion),
    cushionSheen: new THREE.Color(c.cushionSheen),
    metal: new THREE.Color(c.metal),
    logo: new THREE.Color(c.logo),
  }
}

export function snapshotColours(m: HeadphoneMaterials) {
  return {
    shell: m.shell.color.clone(),
    cap: m.cap.color.clone(),
    cushion: m.cushion.color.clone(),
    cushionSheen: m.cushion.sheenColor.clone(),
    metal: m.metal.color.clone(),
    logo: m.logo.color.clone(),
  }
}

type Colours = ReturnType<typeof colourTargets>

export function applyColours(m: HeadphoneMaterials, from: Colours, to: Colours, p: number) {
  m.shell.color.lerpColors(from.shell, to.shell, p)
  m.cap.color.lerpColors(from.cap, to.cap, p)
  m.cushion.color.lerpColors(from.cushion, to.cushion, p)
  m.cushion.sheenColor.lerpColors(from.cushionSheen, to.cushionSheen, p)
  m.metal.color.lerpColors(from.metal, to.metal, p)
  m.logo.color.lerpColors(from.logo, to.logo, p)
}
