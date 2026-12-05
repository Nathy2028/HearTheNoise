import { useEffect, useRef, useState } from 'react'
import { motion, useInView } from 'motion/react'
import clsx from 'clsx'
import { useMotionMode } from '../../motion/MotionModeContext'
import photos from '../../data/photos.json'
import { TornEdge } from '../Hero/TornEdge'
import { tornSheetPath } from '../../lib/torn'
import styles from './Collage.module.css'

type PhotoKey = keyof typeof photos

interface Pasted {
  key: PhotoKey
  alt: string
  className: string
  rotate: number
  /** Which corners get tape. */
  tape: ('tl' | 'tr' | 'bl' | 'br')[]
}

// Ordered by importance — that order drives the stagger (choreograph: order follows importance, not DOM).
const PASTED: Pasted[] = [
  { key: '04', alt: 'Dancers on a lit stage with their arms raised.', className: styles.p04, rotate: -2.5, tape: ['tl', 'br'] },
  { key: '03', alt: 'Two guitarists silhouetted against a bright stage screen.', className: styles.p03, rotate: 3, tape: ['tr'] },
  { key: '01', alt: 'A curly-haired fan in round sunglasses slumped on a sofa.', className: styles.p01, rotate: -3.5, tape: ['tl', 'tr'] },
  { key: '02', alt: 'A guitarist on stage with both arms spread wide.', className: styles.p02, rotate: 5, tape: ['tr'] },
]

const SHEET = tornSheetPath(11)

export function Collage() {
  const { system, reduced } = useMotionMode()
  const board = useRef<HTMLDivElement>(null)
  const { collage, scribble } = system
  const inView = useInView(board, { once: collage.once, margin: '0px 0px -20% 0px' })

  // review-animations: a photo must never "paste" as an empty frame and pop in later.
  // Each one waits until its image is loaded AND decoded; the scribbles wait for all of them.
  const imgs = useRef<(HTMLImageElement | null)[]>([])
  const [ready, setReady] = useState<boolean[]>(() => PASTED.map(() => false))
  const markReady = (i: number) => {
    const img = imgs.current[i]
    const done = () => setReady((r) => (r[i] ? r : r.map((v, j) => (j === i ? true : v))))
    if (img?.decode) img.decode().then(done, done)
    else done()
  }
  useEffect(() => {
    // Cached images can finish before React attaches onLoad.
    imgs.current.forEach((img, i) => img?.complete && img.naturalWidth > 0 && markReady(i))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const allReady = ready.every(Boolean)

  const scribbleTransition = reduced
    ? { duration: 0 } // reduced motion: the scribbles are simply there
    : { duration: scribble.duration, ease: scribble.ease, delay: scribble.delay }

  return (
    <section id="tour" className={styles.section} aria-labelledby="pit-title">
      <div className={styles.intro}>
        <h2 id="pit-title" className={styles.title}>
          Made for <br />
          the pit
        </h2>
        <p className={styles.body}>
          Sealed cups that keep a bass line in one piece at 110&nbsp;dB. Cushions that stay put when the crowd
          doesn't. Then they fold flat for the night bus home.
        </p>
      </div>

      <div ref={board} className={styles.board}>
        <svg className={styles.sheet} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d={SHEET} />
        </svg>

        {PASTED.map((p, i) => {
          const ph = photos[p.key]
          const hidden = reduced ? { opacity: 0, scale: 1, rotate: p.rotate } : { ...collage.from, rotate: p.rotate }
          return (
            <motion.figure
              key={p.key}
              className={clsx(styles.photo, p.className)}
              initial={hidden}
              animate={inView && ready[i] ? { opacity: 1, scale: 1, rotate: p.rotate } : hidden}
              transition={{
                duration: reduced ? 0.2 : collage.duration,
                delay: reduced ? 0 : collage.delays[i],
                ease: collage.ease,
              }}
            >
              <img
                ref={(el) => {
                  imgs.current[i] = el
                }}
                src={ph.src}
                width={ph.width}
                height={ph.height}
                alt={p.alt}
                loading="lazy"
                decoding="async"
                onLoad={() => markReady(i)}
              />
              {p.tape.map((corner) => (
                <span key={corner} className={clsx(styles.tape, styles[corner])} aria-hidden="true" />
              ))}
            </motion.figure>
          )
        })}

        {/* Pencil marks: drawn once, after the photos land (cause → effect). */}
        <svg className={styles.scribbles} viewBox="0 0 1000 625" aria-hidden="true">
          {[
            // loose ring around the small guitarist shot
            'M455 392 C520 338 660 352 652 468 C644 590 488 606 444 512 C418 456 452 398 540 376',
            // arrow from "front row" up into the dancers
            'M96 596 C112 552 138 522 176 494',
            'M152 492 L178 492 L172 516',
            // underline under "night 03"
            'M792 92 c14 -7 28 7 42 0 s28 7 42 0 s28 7 42 0',
          ].map((d) => (
            <motion.path
              key={d}
              d={d}
              // Round caps paint a dot even at length 0, so keep the path hidden until it starts drawing.
              initial={{ pathLength: reduced ? 1 : 0, opacity: reduced ? 1 : 0 }}
              animate={{
                pathLength: (inView && allReady) || reduced ? 1 : 0,
                opacity: (inView && allReady) || reduced ? 1 : 0,
              }}
              transition={{ ...scribbleTransition, opacity: { ...scribbleTransition, duration: 0.01 } }}
            />
          ))}
        </svg>

        <motion.p
          className={clsx(styles.note, styles.noteNight)}
          initial={{ opacity: 0 }}
          animate={{ opacity: inView && allReady ? 1 : 0 }}
          transition={scribbleTransition}
        >
          night 03
        </motion.p>
        <motion.p
          className={clsx(styles.note, styles.noteFront)}
          initial={{ opacity: 0 }}
          animate={{ opacity: inView && allReady ? 1 : 0 }}
          transition={scribbleTransition}
        >
          front row
        </motion.p>
      </div>

      <TornEdge className={styles.edge} front="var(--ink)" back="var(--teal-600)" />
    </section>
  )
}
