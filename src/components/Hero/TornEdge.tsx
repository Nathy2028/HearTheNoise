import { tearPath } from '../../lib/torn'

const BACK = tearPath(7, 1440, 64, 0.34)
const FRONT = tearPath(3, 1440, 64, 0.5)

interface Props {
  className?: string
  /** Colour of the section below (the front sheet). */
  front?: string
  /** The thin layer peeking out behind the tear. */
  back?: string
}

/** Ripped-paper edge between two sections. Static on purpose: it's structure. */
export function TornEdge({ className, front = 'var(--paper)', back = 'var(--teal-600)' }: Props) {
  return (
    <svg className={className} viewBox="0 0 1440 64" preserveAspectRatio="none" aria-hidden="true">
      <path d={BACK} fill={back} />
      <path d={FRONT} fill={front} />
    </svg>
  )
}
