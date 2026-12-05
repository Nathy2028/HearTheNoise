import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { useMotionMode } from './MotionModeContext'
import { reduceStep, type HeroPart } from './config'

interface EnterProps {
  part: HeroPart
  as?: 'div' | 'span' | 'p'
  className?: string
  children?: ReactNode
}

/**
 * One beat of the hero entrance. Timing comes from the active motion system;
 * the element remounts on every mode change so the entrance replays.
 */
export function Enter({ part, as = 'div', className, children }: EnterProps) {
  const { system, reduced, replayKey } = useMotionMode()
  const step = reduced ? reduceStep(system.hero[part]) : system.hero[part]
  const Comp = motion[as]
  return (
    <Comp
      key={replayKey}
      className={className}
      initial={step.from}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      transition={{ delay: step.delay, duration: step.duration, ease: step.ease }}
    >
      {children}
    </Comp>
  )
}
