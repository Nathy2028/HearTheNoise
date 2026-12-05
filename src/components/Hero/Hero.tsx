import { useState, type CSSProperties } from 'react'
import clsx from 'clsx'
import { Enter } from '../../motion/Enter'
import { HeadphonesStage } from '../../three/HeadphonesStage'
import { useContent } from '../../content/useContent'
import { preorder } from '../../lib/preorder'
import { ColorPicker } from './ColorPicker'
import { TornEdge } from './TornEdge'
import styles from './Hero.module.css'

export function Star({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      <path d="M50 0C53 35 65 47 100 50 65 53 53 65 50 100 47 65 35 53 0 50 35 47 47 35 50 0Z" />
    </svg>
  )
}

export function Hero() {
  const { content } = useContent()
  const { hero, colorways } = content
  const [picked, setPicked] = useState(colorways[0].id)
  // If the dataset changes and the picked finish no longer exists, fall back to the first one.
  const colorway = colorways.find((c) => c.id === picked) ?? colorways[0]
  // break-ui: the poster size is fitted to the longest line, so new copy never wraps or overflows.
  const chars = Math.max(...hero.lines.map((l) => l.length))

  return (
    <section
      id="top"
      className={styles.hero}
      aria-label="STATIC headphones"
      data-picker={colorways.length > 1}
      style={{ '--chars': chars } as CSSProperties}
    >
      {/*
        choreograph — Lead: headline (0ms). Decoration: star (fade only, 80ms).
        Support: product (120ms), picker (300ms), copy + CTAs as ONE beat (340ms).
        Decoration: editorial label (fade only, 340ms). Static: nav, torn edge, grain.
      */}
      <div className={styles.poster}>
        {/*
          The two lines are blocks in a grid, so the accessible name joined them with no space
          ("Hear theNoise"). A whitespace node between grid items isn't rendered, so the name is set here.
        */}
        <h1 className={styles.headline} aria-label={hero.lines.join(' ')}>
          <span className={styles.mask}>
            <Enter as="span" part="headline" className={styles.line}>
              {hero.lines[0]}
            </Enter>
          </span>
          <span className={clsx(styles.mask, styles.maskEnd)}>
            <Enter as="span" part="headline" className={styles.line}>
              {hero.lines[1]}
            </Enter>
          </span>
        </h1>
        <Enter as="span" part="star" className={styles.star}>
          <Star />
        </Enter>
        <Enter part="picker" className={styles.pickerSlot}>
          {/* break-ui: a picker with one option is not a choice — hide it. */}
          {colorways.length > 1 && <ColorPicker colorways={colorways} value={colorway.id} onChange={setPicked} />}
        </Enter>
      </div>

      <HeadphonesStage colorway={colorway} className={styles.stage} />

      <Enter part="copy" className={styles.copy}>
        <p className={styles.sub}>{hero.sub}</p>
        <div className={styles.ctas}>
          <button type="button" className="btn btn-primary" onClick={preorder}>
            Pre-order
          </button>
          <a href="#listen" className="btn btn-secondary">
            <svg viewBox="0 0 10 12" aria-hidden="true">
              <path d="M0 0v12l10-6z" />
            </svg>
            Listen
          </a>
        </div>
      </Enter>

      <Enter as="p" part="meta" className={styles.meta}>
        {hero.meta}
      </Enter>

      <TornEdge className={styles.edge} />
    </section>
  )
}
