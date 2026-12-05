import { useRef } from 'react'
import { useInView } from 'motion/react'
import { useMotionMode } from './MotionModeContext'
import type { GroupReveal } from './config'

/**
 * Shared logic for a group that enters on scroll. Returns a ref for the
 * container and a function giving each item its Motion props.
 */
export function useGroupReveal<T extends Element>(pick: (s: ReturnType<typeof useMotionMode>['system']) => GroupReveal) {
  const { system, reduced } = useMotionMode()
  const cfg = pick(system)
  const ref = useRef<T>(null)
  const inView = useInView(ref, { once: cfg.once, margin: '0px 0px -15% 0px' })

  function item(i: number, extra: Record<string, number> = {}) {
    // Reduced motion: opacity only, together, short.
    const hidden = reduced ? { opacity: 0, ...extra } : { ...cfg.from, ...extra }
    const shown = { opacity: 1, x: 0, y: 0, scale: 1, ...extra }
    return {
      initial: hidden,
      animate: inView ? shown : hidden,
      transition: {
        duration: reduced ? 0.2 : cfg.duration,
        delay: reduced ? 0 : (cfg.delays[i] ?? cfg.delays[cfg.delays.length - 1]),
        ease: cfg.ease,
      },
    }
  }

  return { ref, inView, item }
}
