import { useMemo } from 'react'
import type { Survey } from '../domain/model'
import styles from './cloth.module.css'
import { hueOf } from './hue'
import { weave } from './model'

const WIDTH = 176
const HEIGHT = 64

/** A survey's whole cloth at thumbnail size. It draws single responses, so only show it to admins. */
export function Swatch({ survey }: { survey: Survey }) {
  const { columns, rows } = useMemo(() => weave(survey), [survey])
  const threads = columns.reduce((sum, { responses }) => sum + responses.length, 0)
  const pitch = Math.min(5, WIDTH / Math.max(threads, 1))
  const rowHeight = HEIGHT / Math.max(rows.length, 1)

  return (
    <svg className={styles.swatch} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
      {rows.map(({ question, cells }, rowIndex) => {
        const stitches = cells.flatMap((cell) =>
          cell.series === null
            ? []
            : cell.stitches.map((stitch) => ({ ...stitch, hue: hueOf(cell.series ?? 0) })),
        )
        const skipped = cells.findIndex(({ series }) => series !== null)
        const offset = columns
          .slice(0, skipped)
          .reduce((sum, { responses }) => sum + responses.length, 0)
        return stitches.map(({ state, shade, hue }, index) =>
          state === 'answered' ? (
            <g key={`${question.id}-${index}`} data-hue={hue}>
              <rect
                x={(offset + index) * pitch}
                y={rowIndex * rowHeight + 1}
                width={pitch * 0.8}
                height={rowHeight - 2}
                rx={0.6}
                className={styles.stitch}
                data-shade={Math.round(shade * 4)}
              />
            </g>
          ) : null,
        )
      })}
    </svg>
  )
}
