import { useEffect, useState } from 'react'
import { preorder } from '../../lib/preorder'
import { Wordmark } from './Wordmark'
import styles from './Nav.module.css'

// Every link lands on a real section, in page order. (There was a "Tour" link, but the page has
// no tour section — it only matched the collage's id by accident.)
const LINKS = [
  { label: 'Colors', href: '#top' },
  { label: 'Specs', href: '#specs' },
  { label: 'Sound', href: '#listen' },
]

export function Nav() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    // Only crossing the threshold changes state, so this re-renders once per direction, not per scroll event.
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={styles.nav} data-scrolled={scrolled}>
      <div className={styles.bg} aria-hidden="true" />
      <nav className={styles.inner} aria-label="Primary">
        <ul className={styles.links}>
          {LINKS.map((l) => (
            <li key={l.label}>
              <a href={l.href} className={styles.link}>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <a href="#top" className={styles.logo} aria-label="STATIC, back to top">
          <Wordmark className={styles.wordmark} />
        </a>
        <div className={styles.end}>
          <button type="button" className="btn btn-primary btn-sm" onClick={preorder}>
            Pre-order
          </button>
        </div>
      </nav>
    </header>
  )
}
