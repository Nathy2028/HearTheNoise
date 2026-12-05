/** STATIC wordmark: an interference glyph (three broken signal lines) + the name. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 150 30" role="img" aria-label="STATIC">
      <g fill="none" stroke="var(--teal-400)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 8h4l2-3 3 6 2-3h9" />
        <path d="M2 15h7l2 3 3-6 2 3h6" />
        <path d="M2 22h3l2-3 3 6 2-3h10" />
      </g>
      <text
        x="31"
        y="25"
        fill="var(--paper)"
        fontFamily="var(--font-display)"
        fontSize="29"
        textLength="117"
        lengthAdjust="spacing"
      >
        STATIC
      </text>
    </svg>
  )
}
