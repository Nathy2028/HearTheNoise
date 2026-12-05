import { useState } from 'react'
import { useContent } from './useContent'
import type { DatasetId } from './content'

const STATES: { id: DatasetId; label: string }[] = [
  { id: 'demo', label: 'Demo data' },
  { id: 'worst', label: 'Worst case' },
  { id: 'empty', label: 'Empty' },
  { id: 'one', label: 'One' },
]

/**
 * break-ui toggle. Dev server only, and only when the URL already carries ?data=…,
 * so it never appears during the presentation. Plain chrome on purpose: it is not
 * part of the design under test, and switching is instant (no animation).
 */
export function DataToggle() {
  const { dataset, setDataset } = useContent()
  const [visible] = useState(() => import.meta.env.DEV && new URLSearchParams(window.location.search).has('data'))
  if (!visible) return null

  return (
    <div
      role="group"
      aria-label="Test data"
      style={{
        position: 'fixed',
        zIndex: 95,
        left: '50%',
        bottom: '4.75rem',
        translate: '-50% 0',
        display: 'flex',
        gap: 2,
        padding: 3,
        borderRadius: 8,
        background: '#d9d9d9',
        font: '12px/1 system-ui, sans-serif',
      }}
    >
      {STATES.map((s) => (
        <button
          key={s.id}
          type="button"
          aria-pressed={dataset === s.id}
          onClick={() => setDataset(s.id)}
          style={{
            padding: '6px 10px',
            border: 0,
            borderRadius: 6,
            cursor: 'pointer',
            color: '#111',
            background: dataset === s.id ? '#fff' : 'transparent',
            boxShadow: dataset === s.id ? '0 1px 2px rgb(0 0 0 / 0.2)' : 'none',
          }}
        >
          {s.label}
        </button>
      ))}
    </div>
  )
}
