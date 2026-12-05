import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useReducedMotion } from 'motion/react'
import { systems, type MotionMode, type MotionSystem } from './config'

type ChangeSource = 'pointer' | 'keyboard'

interface MotionModeValue {
  mode: MotionMode
  system: MotionSystem
  /** True only when the user asked for less motion AND the active system honours it. */
  reduced: boolean
  /** Bumps on every mode change so the hero can replay its entrance. */
  replayKey: number
  /** How the last change happened — keyboard changes are never animated. */
  lastSource: ChangeSource
  setMode: (mode: MotionMode, source: ChangeSource) => void
}

const Ctx = createContext<MotionModeValue | null>(null)

export function MotionModeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<MotionMode>('skill')
  const [replayKey, setReplayKey] = useState(0)
  const [lastSource, setLastSource] = useState<ChangeSource>('pointer')
  const prefersReduced = useReducedMotion() ?? false
  const system = systems[mode]
  const reduced = system.respectsReducedMotion && prefersReduced

  const setMode = useCallback((next: MotionMode, source: ChangeSource) => {
    setLastSource(source)
    setModeState(next)
    setReplayKey((k) => k + 1)
  }, [])

  // The `S` key flips the mode while presenting.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== 's' && e.key !== 'S') return
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      setMode(mode === 'skill' ? 'noskill' : 'skill', 'keyboard')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode, setMode])

  // CSS reads the same switch through data attributes on <html>.
  useEffect(() => {
    const root = document.documentElement
    root.dataset.motion = mode
    root.dataset.reduced = String(reduced)
  }, [mode, reduced])

  const value = useMemo(
    () => ({ mode, system, reduced, replayKey, lastSource, setMode }),
    [mode, system, reduced, replayKey, lastSource, setMode],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useMotionMode() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useMotionMode must be used inside <MotionModeProvider>')
  return v
}
