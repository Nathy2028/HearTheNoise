import { useEffect, useState, type CSSProperties } from 'react'
import { Tooltip } from '@base-ui/react/tooltip'
import { useMotionMode } from '../../motion/MotionModeContext'
import type { Colorway, ColorwayId } from '../../three/colorways'
import styles from './ColorPicker.module.css'

/** Swatch size + gap: the distance between swatch centres (3 + 0.75rem; 2.75 + 0.5rem on phones). */
const STEP_REM = 3.75
const STEP_REM_NARROW = 3.25

function useIsNarrow() {
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 640px)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)')
    const on = () => setNarrow(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return narrow
}

interface Props {
  colorways: Colorway[]
  value: ColorwayId
  onChange: (id: ColorwayId) => void
}

export function ColorPicker({ colorways, value, onChange }: Props) {
  const { mode } = useMotionMode()
  const narrow = useIsNarrow()
  const skill = mode === 'skill'
  const index = colorways.findIndex((c) => c.id === value)
  const offset = `${index * (narrow ? STEP_REM_NARROW : STEP_REM)}rem`

  // review-animations: was a Motion `layoutId` (main thread) while WebGL keeps the main thread busy.
  // Now one ring moved with a CSS transform transition — compositor-only, written on the element itself.
  // Without skill: the ring moves by animating `top` / `left`.
  const ringStyle: CSSProperties = skill
    ? { transform: narrow ? `translateX(${offset})` : `translateY(${offset})` }
    : narrow
      ? { left: offset }
      : { top: offset }

  return (
    // emil: the first tooltip waits; once one is open, neighbours open instantly (timeout keeps the group warm).
    // Without skill: every tooltip waits, every time.
    <Tooltip.Provider delay={skill ? 400 : 600} closeDelay={0} timeout={skill ? 400 : 0}>
      <div className={styles.picker} role="group" aria-label="Colorway">
        <span className={styles.ring} style={ringStyle} aria-hidden="true" />
        {colorways.map((c) => (
          <Tooltip.Root key={c.id}>
            <Tooltip.Trigger
              className={styles.swatch}
              aria-label={c.name}
              aria-pressed={value === c.id}
              onClick={() => onChange(c.id)}
            >
              <span className={styles.dot} style={{ background: c.swatch }} />
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Positioner side={narrow ? 'top' : 'left'} sideOffset={12}>
                <Tooltip.Popup className={styles.tip}>{c.name}</Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          </Tooltip.Root>
        ))}
      </div>
    </Tooltip.Provider>
  )
}
