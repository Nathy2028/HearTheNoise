import { useLayoutEffect, useRef, useState } from 'react'
import { useMotionMode } from '../../motion/MotionModeContext'
import type { MotionMode } from '../../motion/config'
import styles from './ModeSwitch.module.css'

const OPTIONS: { id: MotionMode; label: string }[] = [
  { id: 'skill', label: 'With skill' },
  { id: 'noskill', label: 'Without skill' },
]

/**
 * The presenter's control. It sits outside the demo, so it always moves the
 * same way regardless of the active mode.
 *
 * emil: "tabs with perfect colour transitions" — a second, fully-active copy of
 * the options sits on top and is clipped to the active option. Animating the
 * clip moves the pill AND swaps the text colour in one motion, with no
 * per-element colour timing to keep in sync.
 */
export function ModeSwitch() {
  const { mode, setMode, lastSource, system } = useMotionMode()
  const pill = useRef<HTMLDivElement>(null)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const [boxes, setBoxes] = useState<{ left: number; right: number }[]>([])

  // Measure each option (fonts can change widths after load, so re-measure on resize).
  useLayoutEffect(() => {
    const el = pill.current
    if (!el) return
    const measure = () => {
      const w = el.clientWidth
      setBoxes(
        buttons.current.map((b) => (b ? { left: b.offsetLeft, right: w - (b.offsetLeft + b.offsetWidth) } : { left: 0, right: 0 })),
      )
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    buttons.current.forEach((b) => b && ro.observe(b))
    return () => ro.disconnect()
  }, [])

  const active = OPTIONS.findIndex((o) => o.id === mode)
  const box = boxes[active]

  return (
    <div className={styles.wrap}>
      <div ref={pill} className={styles.pill} role="group" aria-label="Motion system">
        {OPTIONS.map((o, i) => (
          <button
            key={o.id}
            ref={(el) => {
              buttons.current[i] = el
            }}
            type="button"
            className={styles.option}
            aria-pressed={mode === o.id}
            // A mouse click shouldn't park focus here: the next `S` press would light up a focus ring
            // on the option that's no longer active. Tab still reaches both buttons.
            onPointerDown={(e) => e.pointerType === 'mouse' && e.preventDefault()}
            onClick={() => mode !== o.id && setMode(o.id, 'pointer')}
          >
            {o.label}
          </button>
        ))}
        {box && (
          <div
            className={styles.activeLayer}
            aria-hidden="true"
            style={{
              clipPath: `inset(0 ${box.right}px 0 ${box.left}px round 999px)`,
              // emil: never animate keyboard-initiated actions — `S` snaps it.
              transition: lastSource === 'keyboard' ? 'none' : undefined,
            }}
          >
            {OPTIONS.map((o) => (
              <span key={o.id} className={styles.option}>
                {o.label}
              </span>
            ))}
          </div>
        )}
      </div>
      <p className={styles.status} aria-live="polite">
        <span className={styles.led} data-on={mode === 'skill'} aria-hidden="true" />
        {system.label}
        <kbd className={styles.kbd} aria-label="Press S to switch">
          S
        </kbd>
      </p>
    </div>
  )
}
