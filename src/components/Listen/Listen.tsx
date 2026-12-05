import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import clsx from 'clsx'
import { useMotionMode } from '../../motion/MotionModeContext'
import { SynthLoop } from '../../audio/loop'
import { useContent } from '../../content/useContent'
import styles from './Listen.module.css'

const BARS = 24
const REST = 0.06

/** Log-spaced bin ranges so bass, mids and hats each get bars. */
const TOP_BIN = 72 // ≈13 kHz at 48 kHz / 256-point FFT
const RANGES = Array.from({ length: BARS }, (_, i) => {
  const lo = Math.floor(1.5 * Math.pow(TOP_BIN / 1.5, i / BARS))
  const hi = Math.max(lo + 1, Math.floor(1.5 * Math.pow(TOP_BIN / 1.5, (i + 1) / BARS)))
  return [lo, hi] as const
})
/** Highs carry far less energy than the bass; tilt the display so the whole row moves. */
const TILT = Array.from({ length: BARS }, (_, i) => 1 + (i / BARS) * 2.2)

function PlayIcon() {
  return <path d="M8 5.5v13l11-6.5z" />
}
function PauseIcon() {
  return <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
}

export function Listen() {
  const { system, reduced, mode } = useMotionMode()
  const skill = mode === 'skill'
  const [playing, setPlaying] = useState(false)
  const { track } = useContent().content
  const loop = useRef<SynthLoop | null>(null)
  const bars = useRef<(HTMLSpanElement | null)[]>([])

  useEffect(() => () => loop.current?.dispose(), [])

  // Equalizer: read the analyser every frame and write styles directly — no React state per frame.
  useEffect(() => {
    const els = bars.current
    // Clear whichever property the other mode was driving.
    els.forEach((el) => {
      if (!el) return
      el.style.transform = skill ? `scaleY(${REST})` : ''
      el.style.height = skill ? '' : `${REST * 100}%`
    })
    if (!playing) return
    let raf = 0
    const amp = reduced ? 0.5 : 1
    const frame = () => {
      const data = loop.current?.frequencies()
      if (data) {
        RANGES.forEach(([lo, hi], i) => {
          let sum = 0
          for (let b = lo; b < hi; b++) sum += data[b]
          const v = Math.pow(sum / (hi - lo) / 255, 1.3) * TILT[i] * amp
          const s = REST + (1 - REST) * Math.min(1, v * 1.25)
          const el = els[i]
          if (!el) return
          // emil: animate transform, never height (Without skill animates height, on purpose).
          if (skill) el.style.transform = `scaleY(${s.toFixed(3)})`
          else el.style.height = `${(s * 100).toFixed(1)}%`
        })
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [playing, skill, reduced])

  function toggle() {
    loop.current ??= new SynthLoop()
    if (playing) loop.current.stop()
    else void loop.current.start()
    setPlaying(!playing)
  }

  // Icon morph: crossfade + scale (+ a touch of blur to read as one shape).
  const hidden = reduced
    ? { opacity: 0 }
    : skill
      ? { opacity: 0, scale: 0.6, filter: 'blur(2px)' }
      : { opacity: 0, scale: 0 }
  const shown = reduced ? { opacity: 1 } : { opacity: 1, scale: 1, filter: 'blur(0px)' }

  return (
    <section id="listen" className={styles.section} aria-labelledby="listen-title">
      <div className={styles.copy}>
        <h2 id="listen-title" className={styles.title}>
          Listen
        </h2>
        <p className={styles.body}>
          Hit play. A small loop, synthesised live in your browser: bass and hi-hat, nothing recorded, nothing
          downloaded.
        </p>
      </div>

      <div className={styles.player}>
        <div className={styles.meta}>
          <p className={styles.now}>{playing ? 'Now playing' : 'Paused'}</p>
          {/* break-ui: long titles clamp to two lines; the full title stays available on hover/AT. */}
          <p className={styles.track} title={track.title}>
            {track.title}
          </p>
          <p className={styles.artist}>{track.artist}</p>
        </div>

        <div className={styles.eq} data-playing={playing} aria-hidden="true">
          {Array.from({ length: BARS }, (_, i) => (
            <span
              key={i}
              className={styles.bar}
              ref={(el) => {
                bars.current[i] = el
              }}
            />
          ))}
        </div>

        <button
          type="button"
          className={clsx('btn btn-primary', styles.play)}
          aria-label={playing ? 'Pause' : 'Play'}
          aria-pressed={playing}
          onClick={toggle}
        >
          {/* emil: popLayout so the old icon leaves while the new one enters — one shape, not a queue. */}
          <AnimatePresence mode={skill ? 'popLayout' : 'wait'} initial={false}>
            <motion.svg
              key={playing ? 'pause' : 'play'}
              viewBox="0 0 24 24"
              className={styles.icon}
              initial={hidden}
              animate={shown}
              exit={{ ...hidden, transition: { duration: system.dur.micro * system.exitRatio, ease: system.ease.out } }}
              transition={{ duration: system.dur.micro, ease: system.ease.out }}
            >
              {playing ? <PauseIcon /> : <PlayIcon />}
            </motion.svg>
          </AnimatePresence>
        </button>
      </div>
    </section>
  )
}
