/**
 * Everything the page renders that marketing could change, in one place.
 *
 * break-ui: `demo` is the kind data the page was designed against. `worst` is the
 * realistic worst case — copy a real marketing team could ship, not nonsense —
 * plus `empty` and `one` for the list edge cases. Switch with ?data=worst|empty|one
 * (dev server only; the toggle never ships).
 */
import { colorways as baseColorways, type Colorway } from '../three/colorways'

export interface Spec {
  value: string
  label: string
  /** Optional: a spec can ship without a description. */
  text?: string
}

/**
 * Content limits (decided after break-ui).
 * - specs: a "highlights" sheet — 4 fill one row on desktop and a clean 2×2 on tablet. Extra ones are not shown.
 * - headline: ~12 characters per line keeps the poster type large; longer still fits (it's sized to the copy).
 * - sub: ~90 characters keeps the hero copy to 2–3 lines next to the product.
 * Only `specs` is enforced; the text limits warn in development so whoever edits the copy sees it.
 */
export const LIMITS = { specs: 4, headlineLine: 12, sub: 90 } as const

export function checkContent(c: Content, label: string) {
  if (!import.meta.env.DEV) return
  const warn = (msg: string) => console.warn(`[content:${label}] ${msg}`)
  if (c.specs.length > LIMITS.specs) warn(`${c.specs.length} specs — only the first ${LIMITS.specs} are shown.`)
  c.hero.lines.forEach((l, i) => {
    if (l.length > LIMITS.headlineLine) warn(`headline line ${i + 1} is ${l.length} chars (aim for ≤ ${LIMITS.headlineLine}); the type will shrink to fit.`)
  })
  if (c.hero.sub.length > LIMITS.sub) warn(`hero sub is ${c.hero.sub.length} chars (aim for ≤ ${LIMITS.sub}).`)
}

export interface Content {
  hero: { lines: [string, string]; sub: string; meta: string }
  colorways: Colorway[]
  specs: Spec[]
  track: { title: string; artist: string }
  footer: string[]
}

export const demo: Content = {
  hero: {
    lines: ['Hear the', 'Noise'],
    sub: 'Built for the pit. Tuned for the bedroom.',
    meta: 'STATIC Audio / 2026',
  },
  colorways: baseColorways,
  specs: [
    { value: '40h', label: 'Battery', text: 'Forty hours a charge. Ten minutes on the cable buys you five more.' },
    { value: '−32dB', label: 'Hybrid ANC', text: 'Feed-forward and feedback mics cut the room, not the band.' },
    { value: '40mm', label: 'Drivers', text: 'Bio-cellulose drivers tuned flat, then nudged for low-end punch.' },
    { value: '18mm', label: 'Fold flat', text: 'Folds into an inside pocket. Survives the bottom of the bag.' },
  ],
  track: { title: 'Feedback Loop', artist: 'STATIC · Night 03 session' },
  footer: ['Shipping', 'Warranty', 'Press kit', 'Stockists', 'Instagram'],
}

/** Two extra finishes a product line realistically adds after launch. */
const extraColorways: Colorway[] = [
  {
    id: 'graphite',
    name: 'Midnight Graphite Limited Edition',
    swatch: '#3a4045',
    shell: '#3a4045',
    cap: '#30353a',
    cushion: '#16191b',
    cushionSheen: '#3a4247',
    metal: '#7d868b',
    logo: '#59626a',
  },
  {
    id: 'deepsea',
    name: 'Deep Sea',
    swatch: '#12302d',
    shell: '#163a36',
    cap: '#12302d',
    cushion: '#0c1514',
    cushionSheen: '#2c4a46',
    metal: '#87938f',
    logo: '#3f6e67',
  },
]

export const worst: Content = {
  hero: {
    // A real campaign line: longer words, uneven line lengths.
    lines: ['Hear every', 'last scream'],
    sub: 'Built for the pit, tuned for the bedroom, and quiet enough for the night bus home after the encore.',
    meta: 'STATIC Audio / Spring–Summer 2026 / Limited run',
  },
  colorways: [...baseColorways, ...extraColorways],
  specs: [
    { value: '40 hrs', label: 'Battery life (ANC on)', text: 'Forty hours a charge. Ten minutes on the cable buys you five more.' },
    { value: '−32 dB', label: 'Hybrid active noise cancelling', text: 'Feed-forward and feedback mics cut the room, not the band — even next to the PA stack.' },
    { value: 'LDAC · AAC · SBC', label: 'Codecs' },
    { value: '40 mm', label: 'Drivers', text: 'Bio-cellulose.' },
    { value: '245 g', label: 'Weight', text: 'Lighter than the merch you bought on the way out.' },
  ],
  track: {
    title: 'Feedback Loop (Live from Night 03, Extended Version)',
    artist: 'STATIC feat. Aleksandra Wiśniewska-Kowalczyk',
  },
  footer: ['Shipping & returns', 'Warranty registration', 'Press kit', 'Stockists', 'Instagram', 'Accessibility statement', 'Cookie preferences'],
}

export const empty: Content = { ...demo, specs: [], footer: [] }

export const one: Content = {
  ...demo,
  colorways: [baseColorways[0]],
  specs: [demo.specs[0]],
  footer: [demo.footer[0]],
}

export const datasets = { demo, worst, empty, one } as const
export type DatasetId = keyof typeof datasets

/** Dev-only: which dataset the URL asks for. Production always gets `demo`. */
export function datasetFromUrl(): DatasetId {
  if (!import.meta.env.DEV) return 'demo'
  const v = new URLSearchParams(window.location.search).get('data')
  return v && v in datasets ? (v as DatasetId) : 'demo'
}
