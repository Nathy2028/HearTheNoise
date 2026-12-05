import { useRef } from 'react'
import { motion, useInView } from 'motion/react'
import { useMotionMode } from '../../motion/MotionModeContext'
import { preorder } from '../../lib/preorder'
import { TornEdge } from '../Hero/TornEdge'
import { PastedPrint } from '../Print/PastedPrint'
import { Wordmark } from '../Nav/Wordmark'
import { useContent } from '../../content/useContent'
import styles from './Finale.module.css'

export function Finale() {
  const { system, reduced } = useMotionMode()
  const { footer } = useContent().content
  const ref = useRef<HTMLHeadingElement>(null)
  const step = system.reveal
  const inView = useInView(ref, { once: step.once, margin: '0px 0px -15% 0px' })
  const hidden = reduced ? { opacity: 0 } : step.from

  return (
    <>
      <section className={styles.cta} aria-labelledby="cta-title">
        <TornEdge className={styles.edge} front="var(--paper)" back="var(--teal-600)" />
        <div className={styles.inner}>
          <PastedPrint
            photo="06"
            alt="Double exposure: a figure holding flowers over a sunset sea."
            rotate={2.5}
            tape={['tl', 'tr', 'br']}
            className={styles.print}
          />
          <div className={styles.text}>
          <motion.h2
            ref={ref}
            id="cta-title"
            className={styles.title}
            initial={hidden}
            animate={inView ? { opacity: 1, y: 0 } : hidden}
            transition={{ duration: reduced ? 0.2 : step.duration, ease: step.ease }}
          >
            Turn it up.
          </motion.h2>
          <p className={styles.sub}>STATIC One. Three colours, one volume knob you'll never need.</p>
          <button type="button" className="btn btn-primary" onClick={preorder}>
            Pre-order
          </button>
          </div>
        </div>
      </section>

      <footer className={styles.footer}>
        <div className={styles.footTop}>
          <Wordmark className={styles.wordmark} />
          {footer.length > 0 && (
          <ul className={styles.links}>
            {footer.map((l) => (
              <li key={l}>
                {/* Fake links: STATIC is fictional. */}
                <a href="#top">{l}</a>
              </li>
            ))}
          </ul>
          )}
        </div>
        <p className={styles.legal}>© STATIC Audio — a fictional brand for a class demo</p>
      </footer>
    </>
  )
}
