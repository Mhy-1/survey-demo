import { memo, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import type { Lang } from '../domain/model'
import { readText } from '../domain/model'
import { formatDate } from '../i18n/format'
import styles from './cloth.module.css'
import { threadCentre, type Geometry, type Group } from './geometry'
import { hueOf } from './hue'
import type { Cloth, ClothCell, ClothColumn, ClothRow } from './model'

const ROW_HEIGHT = 36
const MIDDLE = ROW_HEIGHT / 2
const STITCH_HEIGHT = 27
const FRINGE = 16

type ClothProps = {
  cloth: Cloth
  geometry: Geometry
  lang: Lang
  /** The thread to weave in once, for a response that has just arrived. */
  arriving: number | null
}

export const ClothPicture = memo(function ClothPicture({
  cloth,
  geometry,
  lang,
  arriving,
}: ClothProps) {
  return (
    <>
      <div className={styles.versions}>
        {cloth.columns.map((column, index) => {
          const group = geometry.groups[index]
          return (
            group && <VersionHead key={column.version} column={column} group={group} lang={lang} />
          )
        })}
      </div>
      {cloth.rows.map((row, index) => (
        <div
          key={row.question.id}
          className={styles.row}
          data-retired={row.retired}
          style={{ '--row': index } as CSSProperties}
        >
          <span className={styles.rowLabel}>{readText(row.question.title, lang)}</span>
          <Threads
            row={row}
            geometry={geometry}
            odd={index % 2 === 1}
            lang={lang}
            arriving={arriving}
          />
        </div>
      ))}
      <Fringe geometry={geometry} mirrored={lang === 'ar'} />
    </>
  )
})

/** The loose ends below the last row, one for each person. */
function Fringe({ geometry, mirrored }: { geometry: Geometry; mirrored: boolean }) {
  const threads = geometry.groups.reduce((sum, { count }) => sum + count, 0)
  const ends = Array.from({ length: threads }, (_, index) => {
    const x = threadCentre(geometry, index)
    return `M${x} 0V${FRINGE - (index % 3) * 3}`
  })
  return (
    <svg
      width={geometry.width}
      height={FRINGE}
      className={`${styles.weave} ${styles.fringe}`}
      data-mirrored={mirrored}
    >
      <path d={ends.join('')} className={styles.warp} />
    </svg>
  )
}

function VersionHead({ column, group, lang }: { column: ClothColumn; group: Group; lang: Lang }) {
  const { t } = useTranslation()
  const describe = () => {
    if (column.planned) return t('cloth.planned')
    const date = formatDate(column.publishedAt, lang)
    if (group.width < 150) return date
    return `${date} · ${t('home.responses', { count: column.responses.length })}`
  }
  return (
    <div
      className={styles.version}
      data-planned={column.planned}
      style={{ insetInlineStart: group.start }}
    >
      <bdi className={styles.versionMark}>v{column.version}</bdi>
      {group.width >= 70 && <span>{describe()}</span>}
    </div>
  )
}

type ThreadsProps = {
  row: ClothRow
  geometry: Geometry
  odd: boolean
  lang: Lang
  arriving: number | null
}

function Threads({ row, geometry, odd, lang, arriving }: ThreadsProps) {
  const { t } = useTranslation()
  const { width, groups, gap } = geometry
  return (
    <div className={styles.threads}>
      <svg
        width={width}
        height={ROW_HEIGHT}
        viewBox={`0 0 ${width} ${ROW_HEIGHT}`}
        className={styles.weave}
        data-mirrored={lang === 'ar'}
      >
        {row.cells.map((cell, index) => {
          const group = groups[index]
          if (!group) return null
          return (
            <g key={index}>
              {index > 0 && (
                <Joint
                  cell={cell}
                  before={row.cells[index - 1]}
                  x={group.start - gap}
                  width={gap}
                />
              )}
              <Section
                cell={cell}
                group={group}
                pitch={geometry.pitch}
                odd={odd}
                arriving={arriving}
              />
            </g>
          )
        })}
      </svg>
      {row.cells.map((cell, index) => {
        const group = groups[index]
        if (cell.series !== null || !group || group.width < 96) return null
        const removed = row.cells.slice(0, index).some(({ series }) => series !== null)
        return (
          <span key={index} className={styles.absent} style={{ insetInlineStart: group.start }}>
            {t(removed ? 'cloth.removed' : 'cloth.notYet')}
          </span>
        )
      })}
    </div>
  )
}

type SectionProps = {
  cell: ClothCell
  group: Group
  pitch: number
  odd: boolean
  arriving: number | null
}

function Section({ cell, group, pitch, odd, arriving }: SectionProps) {
  const { start, width, first, count } = group
  const thread = Math.min(10, Math.max(1.4, pitch * 0.76))
  const centre = (index: number) => start + (index + 0.5) * pitch
  const warp = Array.from({ length: count }, (_, i) => `M${centre(i)} 0V${ROW_HEIGHT}`).join('')

  // Plain weave: the question's thread passes over every second person's.
  const over = cell.stitches
    .map(({ state }, i) =>
      state === 'answered' && (i % 2 === 0) === odd
        ? `M${start + i * pitch} ${MIDDLE}h${pitch}`
        : '',
    )
    .join('')

  if (cell.series === null) return <path d={warp} className={styles.warpFaint} />

  const woven = count > 0 ? count * pitch : width
  const ghosts = count === 0 ? Math.floor(width / 14) : 0
  return (
    <g data-hue={hueOf(cell.series)}>
      <path d={warp} className={styles.warp} />
      <path d={`M${start} ${MIDDLE}h${woven}`} className={styles.weft} />
      {Array.from({ length: ghosts }, (_, index) => (
        <rect
          key={index}
          x={start + index * 14 + 3}
          y={MIDDLE - STITCH_HEIGHT / 2}
          width={8}
          height={STITCH_HEIGHT}
          rx={4}
          className={styles.ghost}
        />
      ))}
      {cell.stitches.map(({ state, shade }, index) => {
        if (state !== 'answered' && state !== 'blank') return null
        const blank = state === 'blank'
        const height = blank ? 5 : STITCH_HEIGHT
        return (
          <rect
            key={index}
            x={centre(index) - thread / 2}
            y={MIDDLE - height / 2}
            width={thread}
            height={height}
            rx={Math.min(thread / 2, height / 2, 3.5)}
            className={blank ? styles.blank : styles.stitch}
            data-shade={blank ? undefined : Math.round(shade * 4)}
            data-arriving={first + index === arriving || undefined}
          />
        )
      })}
      <path d={over} className={styles.weftOver} />
    </g>
  )
}

type JointProps = { cell: ClothCell; before: ClothCell | undefined; x: number; width: number }

/** How the thread crosses from one version to the next. */
function Joint({ cell, before, x, width }: JointProps) {
  const arrives = before && before.series !== null ? hueOf(before.series) : null
  const leaves = cell.series !== null ? hueOf(cell.series) : null
  const joined = cell.joint === 'same' || cell.joint === 'note'

  if (joined && leaves !== null) {
    return (
      <g data-hue={leaves}>
        <path d={`M${x} ${MIDDLE}h${width}`} className={styles.weft} />
        {cell.joint === 'note' && (
          <circle
            cx={x + width / 2}
            cy={MIDDLE}
            r={Math.min(4.5, width / 3)}
            className={styles.knot}
          />
        )}
      </g>
    )
  }
  const stub = width * 0.3
  return (
    <>
      {arrives !== null && (
        <path data-hue={arrives} d={`M${x} ${MIDDLE}h${stub}m0-6v12`} className={styles.cutEnd} />
      )}
      {leaves !== null && (
        <path
          data-hue={leaves}
          d={`M${x + width} ${MIDDLE}h${-stub}m0-6v12`}
          className={styles.cutEnd}
        />
      )}
    </>
  )
}
