import type { ReactNode } from 'react'
import type { Level } from '../domain/compare'

const PATHS = {
  up: <path d="M10 15.5v-11m-4.5 4.5L10 4.5 14.5 9" />,
  down: <path d="M10 4.5v11m-4.5-4.5 4.5 4.5 4.5-4.5" />,
  close: <path d="m5 5 10 10M15 5 5 15" />,
  plus: <path d="M10 4v12M4 10h12" />,
  download: <path d="M10 3.5v9m-4-3.5 4 4 4-4M4 16.5h12" />,
  chevron: <path d="m5.5 8 4.5 4.5L14.5 8" />,
  undo: <path d="M4 8h8a4 4 0 0 1 0 8H8M7 4.5 3.5 8 7 11.5" />,
  warning: <path d="M10 7v4m0 2.8v.1M10 3 2.5 16.5h15L10 3Z" />,
  // A thread that runs on, a thread with a knot, and a thread that is cut.
  safe: <path d="M2 10h16" />,
  note: (
    <>
      <path d="M2 10h5m6 0h5" />
      <circle cx="10" cy="10" r="3" />
    </>
  ),
  breaking: <path d="M2 10h5m6 0h5M7.5 5.5v9m5-9v9" />,
} satisfies Record<string, ReactNode> & Record<Level, ReactNode>

/** Decorative by design: every icon sits next to text or inside a labelled control. */
export function Icon({ name, size = 20 }: { name: keyof typeof PATHS; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  )
}
