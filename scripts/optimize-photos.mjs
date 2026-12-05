/**
 * photos/*.jpg  →  public/photos/*.webp
 *
 * Black-and-white halftone, like a photocopied gig poster: high contrast, deep
 * blacks, visible dots on a 45° screen. The dots are baked into the image so the
 * browser does no filtering at runtime. Also writes src/data/photos.json with
 * the output sizes, so every <img> gets width/height and nothing shifts on load.
 *
 * Run: npm run photos
 */
import sharp from 'sharp'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const SRC = 'photos'
const OUT = 'public/photos'
const MANIFEST = 'src/data/photos.json'
/**
 * animation-performance: each photo is sized for its largest slot on screen at 2× density,
 * not a blanket 1600px. Widths in CSS px: 04 ≈ 660 (50% of the 1320px board), 01 ≈ 345,
 * 03 ≈ 250, 02 ≈ 172, the 05 print ≤ 560 and the 06 print ≈ 660. Anything bigger is bytes
 * to download and pixels to decode that nobody sees. The dot screen is generated at the
 * output size (cell = width / 110), so the halftone reads the same at any size.
 */
const PHOTOS = {
  '01': { src: '01.jpg', width: 720 },
  '02': { src: '02.jpg', width: 360 },
  '03': { src: '03.jpg', width: 520 },
  // photos/04.jpg is a byte-for-byte copy of 05.jpg; the dancers original is SDADS.jpg.
  '04': { src: 'SDADS.jpg', width: 1320 },
  '05': { src: '05.jpg', width: 1120 },
  '06': { src: '06.jpg', width: 1320 },
}
const PAPER = [0xed, 0xea, 0xe2]
const INK = [0x0a, 0x0a, 0x0a]
const ANGLE = Math.PI / 4

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

/** Deterministic per-cell jitter, for a little toner grit. */
function hash(a, b) {
  let h = (a * 374761393 + b * 668265263) | 0
  h = (h ^ (h >>> 13)) * 1274126177
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}

async function halftone(key, { src, width }) {
  const { data, info } = await sharp(path.join(SRC, src))
    .rotate()
    .resize({ width, withoutEnlargement: true })
    .grayscale()
    .toColourspace('b-w')
    .normalise()
    .linear(1.3, -38) // push contrast before screening
    .raw()
    .toBuffer({ resolveWithObject: true })

  const W = info.width
  const H = info.height
  const C = info.channels
  // Dot pitch scales with the image so dots stay visible at display size.
  const cell = Math.max(5, Math.round(W / 110))
  // Local tone per cell comes from a blurred copy (cheap area average).
  // (Force b-w on output too: sharp otherwise converts back to 3-channel sRGB.)
  const { data: tone, info: toneInfo } = await sharp(data, { raw: { width: W, height: H, channels: C } })
    .blur(cell * 0.45)
    .toColourspace('b-w')
    .raw()
    .toBuffer({ resolveWithObject: true })
  const TC = toneInfo.channels

  const out = Buffer.alloc(W * H * 3)
  const cos = Math.cos(ANGLE)
  const sin = Math.sin(ANGLE)
  const aa = (edge) => clamp(0.5 + edge * cell, 0, 1) // ~1px anti-aliasing

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = (x * cos + y * sin) / cell
      const v = (-x * sin + y * cos) / cell
      const iu = Math.floor(u)
      const iv = Math.floor(v)
      const cu = iu + 0.5
      const cv = iv + 0.5
      const sx = clamp(Math.round((cu * cos - cv * sin) * cell), 0, W - 1)
      const sy = clamp(Math.round((cu * sin + cv * cos) * cell), 0, H - 1)

      let d = 1 - tone[(sy * W + sx) * TC] / 255
      d = clamp((d - 0.06) / 0.8 + (hash(iu, iv) - 0.5) * 0.06, 0, 1)
      if (d > 0.86) d = 1 // deep, solid blacks
      if (d < 0.05) d = 0 // clean paper in the highlights

      const dist = Math.hypot(u - cu, v - cv)
      // Dot area = tone. Past 50% the screen inverts: white dots on black.
      const ink = d <= 0.5 ? aa(Math.sqrt(d / Math.PI) - dist) : 1 - aa(Math.sqrt((1 - d) / Math.PI) - dist)

      const o = (y * W + x) * 3
      out[o] = PAPER[0] + (INK[0] - PAPER[0]) * ink
      out[o + 1] = PAPER[1] + (INK[1] - PAPER[1]) * ink
      out[o + 2] = PAPER[2] + (INK[2] - PAPER[2]) * ink
    }
  }

  const name = `${key}.webp`
  // Lossless: a halftone is near-binary, so lossless WebP is smaller than lossy q82 and
  // keeps the dots crisp (no ringing around each dot).
  const info2 = await sharp(out, { raw: { width: W, height: H, channels: 3 } })
    .webp({ lossless: true, effort: 6 })
    .toFile(path.join(OUT, name))
  return { name, width: W, height: H, bytes: info2.size }
}

await mkdir(OUT, { recursive: true })
await mkdir(path.dirname(MANIFEST), { recursive: true })
const manifest = {}
for (const [key, photo] of Object.entries(PHOTOS)) {
  const r = await halftone(key, photo)
  manifest[key] = { src: `/photos/${r.name}`, width: r.width, height: r.height }
  console.log(`${photo.src} → ${r.name}  ${r.width}×${r.height}  ${(r.bytes / 1024).toFixed(0)} KB`)
}
await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n')
console.log(`wrote ${MANIFEST}`)
