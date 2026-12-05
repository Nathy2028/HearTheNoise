import { motion } from 'motion/react'
import { useGroupReveal } from '../../motion/useGroupReveal'
import { PastedPrint } from '../Print/PastedPrint'
import { useContent } from '../../content/useContent'
import { LIMITS } from '../../content/content'
import styles from './Specs.module.css'

/**
 * Keep a number glued to its unit ("40 hrs", "−32 dB") and a "·" glued to the word before it,
 * so lists like "LDAC · AAC · SBC" wrap between items and never start a line with a dot.
 */
const glueUnits = (v: string) => v.replace(/(d)s+(?=[^s·])/g, '$1 ').replace(/s+·/g, ' ·')

export function Specs() {
  // choreograph: one entrance for the group — the cards, not their contents, are what moves.
  const { ref, item } = useGroupReveal<HTMLUListElement>((s) => s.specs)
  // Capped at LIMITS.specs (4): one full row on desktop, 2×2 on tablet, never an orphan card.
  const specs = useContent().content.specs.slice(0, LIMITS.specs)

  return (
    <section id="specs" className={styles.section} aria-labelledby="specs-title">
      <div className={styles.head}>
        <div className={styles.headText}>
          <p className={styles.kicker}>STATIC One — spec sheet</p>
          <h2 id="specs-title" className={styles.title}>
            Loud on paper
          </h2>
        </div>
        <PastedPrint
          photo="05"
          alt="Close-up of a worn stage outfit: polka-dot straps over a faded panel."
          rotate={-3}
          tape={['tl', 'br']}
          className={styles.print}
        />
      </div>
      {/* break-ui: no specs → no empty list. */}
      {specs.length > 0 && (
      <ul ref={ref} className={styles.grid}>
        {specs.map((s, i) => (
          <motion.li key={s.label} className={styles.card} {...item(i)}>
            <p className={styles.label}>{s.label}</p>
            <p className={styles.value} data-long={s.value.length > 8}>
              {glueUnits(s.value)}
            </p>
            {/* break-ui: an optional description is omitted, not replaced by an empty line. */}
            {s.text && <p className={styles.text}>{s.text}</p>}
          </motion.li>
        ))}
      </ul>
      )}
    </section>
  )
}
