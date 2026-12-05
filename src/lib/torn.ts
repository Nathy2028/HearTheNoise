/** Seeded PRNG so every tear is identical on every load. */
export function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A ragged horizontal tear across a w×h box, filled below the tear. */
export function tearPath(seed: number, w = 1440, h = 64, base = 0.46) {
  const rand = mulberry32(seed)
  let d = `M0 ${h} L0 ${(h * base).toFixed(1)}`
  let x = 0
  while (x < w) {
    x = Math.min(w, x + 6 + rand() * 18)
    const wander = Math.sin(x / 130 + seed) * h * 0.12
    const bite = rand() < 0.08 ? rand() * h * 0.22 : 0 // the odd deeper tear
    const y = h * base + wander + (rand() - 0.5) * h * 0.16 + bite
    d += ` L${x.toFixed(1)} ${y.toFixed(1)}`
  }
  return `${d} L${w} ${h} Z`
}

/** A whole torn sheet (all four edges ragged), in a 0–100 viewBox. */
export function tornSheetPath(seed: number, jag = 1.6) {
  const rand = mulberry32(seed)
  const pts: string[] = []
  const edge = (x0: number, y0: number, x1: number, y1: number) => {
    const len = Math.hypot(x1 - x0, y1 - y0)
    const steps = Math.max(8, Math.round(len / 1.6))
    // Outward normal for a clockwise sheet.
    const nx = (y1 - y0) / len
    const ny = -(x1 - x0) / len
    for (let i = 0; i < steps; i++) {
      const t = i / steps
      const off = (rand() - 0.5) * jag + (rand() < 0.06 ? -rand() * jag * 2 : 0)
      pts.push(`${(x0 + (x1 - x0) * t + nx * off).toFixed(2)} ${(y0 + (y1 - y0) * t + ny * off).toFixed(2)}`)
    }
  }
  edge(2, 3, 98, 1)
  edge(98, 1, 99, 97)
  edge(99, 97, 1, 99)
  edge(1, 99, 2, 3)
  return `M${pts.join(' L')} Z`
}
