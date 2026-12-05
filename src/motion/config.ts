/**
 * The two motion systems the "With skill / Without skill" switch flips between.
 * Every animated thing on the page reads its timing from here (JS) or from the
 * matching CSS custom properties in `src/styles/tokens.css` (CSS). Nothing else
 * hardcodes a duration or a curve.
 */
import type { Easing } from 'motion/react'

export type MotionMode = 'skill' | 'noskill'

type Bezier = [number, number, number, number]

/** A pose an element animates *from* on entrance. Values are Motion props. */
// A type alias (not an interface) so it is assignable to Motion's indexed Target type.
export type EnterFrom = {
  opacity?: number
  x?: number | string
  y?: number | string
  scale?: number
}

export interface EnterStep {
  from: EnterFrom
  delay: number // s
  duration: number // s
  ease: Easing
}

export type HeroPart = 'headline' | 'star' | 'product' | 'picker' | 'copy' | 'meta'

/** A group that enters when scrolled into view (collage photos, spec cards). */
export interface GroupReveal {
  from: EnterFrom
  duration: number
  ease: Easing
  /** Per-item delays, in importance order. */
  delays: number[]
  /** Play once per visit, or every time it scrolls into view. */
  once: boolean
}

export interface MotionSystem {
  mode: MotionMode
  /** Shown next to the switch so the audience knows which rules are live. */
  label: string
  ease: {
    /** Entering / exiting. */
    out: Easing
    /** Moving or morphing while on screen. */
    inOut: Easing
    /** Colour / hover changes. */
    hover: Easing
  }
  /** Seconds. */
  dur: {
    press: number
    micro: number
    ui: number
    reveal: number
    /** Material colour crossfade on the 3D model. */
    colour: number
  }
  /** Exit duration = enter duration × exitRatio. */
  exitRatio: number
  /** Whether `prefers-reduced-motion` is honoured. */
  respectsReducedMotion: boolean
  hero: Record<HeroPart, EnterStep>
  collage: GroupReveal
  /** Pencil scribbles drawing themselves (stroke-dashoffset via pathLength). */
  scribble: { duration: number; ease: Easing; delay: number }
  specs: GroupReveal
  /** Single headings revealed on scroll ("Turn it up."). */
  reveal: EnterStep & { once: boolean }
  product: {
    /** Release after a drag: spring seeded with velocity, or a fixed tween. */
    release:
      | { kind: 'spring'; duration: number; bounce: number }
      | { kind: 'tween'; duration: number; ease: Easing; blocksInput: boolean }
    /** Pointer → rotation smoothing for the idle mouse parallax (null = raw). */
    parallaxSpring: { stiffness: number; damping: number; mass: number } | null
    /** Rubber-band past the tilt limit, or a hard wall. */
    rubberBand: boolean
    /** Grabbing maps the pointer to an absolute angle (the model jumps). */
    absoluteGrab: boolean
  }
}

// emil: custom curves — the built-in CSS easings are too weak.
const EASE_OUT: Bezier = [0.23, 1, 0.32, 1]
const EASE_IN_OUT: Bezier = [0.77, 0, 0.175, 1]
const EASE_CSS: Bezier = [0.25, 0.1, 0.25, 1]

export const skillOn: MotionSystem = {
  mode: 'skill',
  label: 'emil-design-eng: ON',
  ease: { out: EASE_OUT, inOut: EASE_IN_OUT, hover: EASE_CSS },
  // emil: press 100–160ms, tooltips 125–200ms, UI under 300ms.
  dur: { press: 0.14, micro: 0.15, ui: 0.22, reveal: 0.4, colour: 0.25 },
  // emil: exits ~20% faster than entrances.
  exitRatio: 0.8,
  respectsReducedMotion: true,
  // choreograph: lead first, support overlaps, decoration only fades.
  // Gaps shrink (120 → 180 → 40ms) so it reads as one wave, not a queue. Ends ≈ 670ms.
  hero: {
    headline: { from: { opacity: 0, y: '40%' }, delay: 0, duration: 0.5, ease: EASE_OUT },
    star: { from: { opacity: 0 }, delay: 0.08, duration: 0.3, ease: EASE_OUT },
    // emil: never animate from scale(0) — start at 0.95 with opacity.
    product: { from: { opacity: 0, scale: 0.95 }, delay: 0.12, duration: 0.55, ease: EASE_OUT },
    picker: { from: { opacity: 0, x: 8 }, delay: 0.3, duration: 0.32, ease: EASE_OUT },
    copy: { from: { opacity: 0, y: 8 }, delay: 0.34, duration: 0.32, ease: EASE_OUT },
    meta: { from: { opacity: 0 }, delay: 0.34, duration: 0.3, ease: EASE_OUT },
  },
  // Photos "press onto the wall": from slightly large, never from nothing. Once per visit.
  // choreograph: non-uniform gaps (90 → 70 → 50ms), ordered by importance.
  collage: { from: { opacity: 0, scale: 1.04 }, duration: 0.35, ease: EASE_OUT, delays: [0, 0.09, 0.16, 0.21], once: true },
  // Starts as the last photo settles; a drawing has cause → effect, so it follows.
  scribble: { duration: 0.6, ease: EASE_IN_OUT, delay: 0.32 },
  // choreograph: product-UI stagger, 30–80ms gaps, total under ~300ms.
  specs: { from: { opacity: 0, y: 12 }, duration: 0.3, ease: EASE_OUT, delays: [0, 0.05, 0.09, 0.12], once: true },
  reveal: { from: { opacity: 0, y: 16 }, delay: 0, duration: 0.45, ease: EASE_OUT, once: true },
  product: {
    // gestures: bounce only at the end of a drag — force was applied.
    release: { kind: 'spring', duration: 0.6, bounce: 0.2 },
    // emil: spring-smoothed mouse tracking; raw mapping feels artificial.
    parallaxSpring: { stiffness: 60, damping: 18, mass: 1 },
    rubberBand: true,
    absoluteGrab: false,
  },
}

/** What a generic agent ships: slow, linear/ease-in, uniform, from nothing. */
export const skillOff: MotionSystem = {
  mode: 'noskill',
  label: 'emil-design-eng: OFF',
  ease: { out: 'easeIn', inOut: 'linear', hover: 'linear' },
  dur: { press: 0, micro: 0.7, ui: 0.8, reveal: 0.9, colour: 0.8 },
  exitRatio: 1,
  respectsReducedMotion: false,
  hero: {
    headline: { from: { opacity: 0, y: 120 }, delay: 0, duration: 0.8, ease: 'easeIn' },
    star: { from: { opacity: 0, scale: 0 }, delay: 0.2, duration: 0.8, ease: 'easeIn' },
    product: { from: { opacity: 0, scale: 0 }, delay: 0.4, duration: 0.8, ease: 'easeIn' },
    picker: { from: { opacity: 0, scale: 0 }, delay: 0.6, duration: 0.8, ease: 'easeIn' },
    copy: { from: { opacity: 0, y: 60 }, delay: 0.8, duration: 0.8, ease: 'easeIn' },
    meta: { from: { opacity: 0, y: 60 }, delay: 1.0, duration: 0.8, ease: 'easeIn' },
  },
  // Uniform 300ms gaps, from nothing, linear — and it replays every time it scrolls into view.
  collage: { from: { opacity: 0, scale: 0 }, duration: 0.8, ease: 'linear', delays: [0, 0.3, 0.6, 0.9], once: false },
  scribble: { duration: 0.9, ease: 'linear', delay: 1.2 },
  specs: { from: { opacity: 0, scale: 0 }, duration: 0.8, ease: 'linear', delays: [0, 0.2, 0.4, 0.6], once: false },
  reveal: { from: { opacity: 0, y: 80 }, delay: 0, duration: 0.9, ease: 'easeIn', once: false },
  product: {
    release: { kind: 'tween', duration: 0.8, ease: 'easeIn', blocksInput: true },
    parallaxSpring: null,
    rubberBand: false,
    absoluteGrab: true,
  },
}

export const systems: Record<MotionMode, MotionSystem> = { skill: skillOn, noskill: skillOff }

/** Reduced-motion version of an entrance (only used when the system honours it). */
export function reduceStep(step: EnterStep): EnterStep {
  // choreograph: collapse, don't just shorten — everything together, opacity only.
  return { from: { opacity: 0 }, delay: 0, duration: 0.2, ease: step.ease }
}
