import { useEffect, useRef, useState } from 'react'
import { motion, useInView } from 'motion/react'
import clsx from 'clsx'
import { useMotionMode } from '../../motion/MotionModeContext'
import photos from '../../data/photos.json'
import styles from './PastedPrint.module.css'

type Corner = 'tl' | 'tr' | 'bl' | 'br'

interface Props {
  photo: keyof typeof photos
  alt: string
  rotate: number
  tape?: Corner[]
  className?: string
}

/**
 * A single halftone print taped to the page. Same entrance as the collage photos
 * (press onto the wall: from 1.04, never from 0), and — like them — it waits for its
 * image to be decoded so it never pastes an empty frame.
 */
export function PastedPrint({ photo, alt, rotate, tape = ['tl', 'tr'], className }: Props) {
  const { system, reduced } = useMotionMode()
  const cfg = system.collage
  const ref = useRef<HTMLElement>(null)
  const img = useRef<HTMLImageElement>(null)
  const inView = useInView(ref, { once: cfg.once, margin: '0px 0px -20% 0px' })
  const [ready, setReady] = useState(false)
  const ph = photos[photo]

  const markReady = () => {
    const el = img.current
    const done = () => setReady(true)
    if (el?.decode) el.decode().then(done, done)
    else done()
  }
  useEffect(() => {
    // Cached images can finish before React attaches onLoad.
    if (img.current?.complete && img.current.naturalWidth > 0) markReady()
  }, [])

  const hidden = reduced ? { opacity: 0, scale: 1, rotate } : { ...cfg.from, rotate }
  return (
    <motion.figure
      ref={ref}
      className={clsx(styles.print, className)}
      initial={hidden}
      animate={inView && ready ? { opacity: 1, scale: 1, rotate } : hidden}
      transition={{ duration: reduced ? 0.2 : cfg.duration, ease: cfg.ease }}
    >
      <img
        ref={img}
        src={ph.src}
        width={ph.width}
        height={ph.height}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={markReady}
      />
      {tape.map((c) => (
        <span key={c} className={clsx(styles.tape, styles[c])} aria-hidden="true" />
      ))}
    </motion.figure>
  )
}
