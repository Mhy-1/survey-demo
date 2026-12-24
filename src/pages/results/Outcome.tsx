import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLang } from '../../app/store'
import type { Comment } from '../../domain/analytics'
import type { SharedOption, SharedOutcome } from '../../domain/audience'
import { readText, type Question, type ScaleQuestion } from '../../domain/model'
import { SMALLEST_GROUP } from '../../domain/policy'
import { formatAverage, formatPercent, formatRange } from '../../i18n/format'
import controls from '../../ui/controls.module.css'
import styles from './results.module.css'

export function OutcomeView({ outcome, question }: { outcome: SharedOutcome; question: Question }) {
  const { t } = useTranslation()
  switch (outcome.type) {
    case 'choice':
      return <Choices options={outcome.options} multiple={outcome.multiple} />
    case 'tooFew':
      return <p className={styles.quiet}>{t('results.tooFew')}</p>
    case 'private':
      return <p className={styles.quiet}>{t('results.private')}</p>
    case 'yesno': {
      const total = outcome.yes + outcome.no
      return (
        <ul className={styles.bars}>
          <Bar label={t('results.yes')} count={outcome.yes} total={total} />
          <Bar label={t('results.no')} count={outcome.no} total={total} />
        </ul>
      )
    }
    case 'scale':
      return question.type === 'scale' ? (
        <ScaleChart counts={outcome.counts} average={outcome.average} question={question} />
      ) : null
    case 'text':
      return <Comments comments={outcome.comments} />
  }
}

type BarProps = { label: string; count: number; total: number; hint?: string | null }

/** A share of nobody is not zero percent, so an empty total gets a dash. */
function Bar({ label, count, total, hint }: BarProps) {
  const lang = useLang()
  const share = total ? (count / total) * 100 : 0
  return (
    <li className={styles.bar}>
      <span>{label}</span>
      <span className={styles.track}>
        <span className={styles.fill} style={{ inlineSize: `${share}%` }} />
      </span>
      <bdi className={styles.barValue}>
        {total ? (
          <>
            {formatPercent(count, total, lang)} <span>({count})</span>
          </>
        ) : (
          '–'
        )}
      </bdi>
      {hint && <span className={styles.barHint}>{hint}</span>}
    </li>
  )
}

function Choices({ options, multiple }: { options: readonly SharedOption[]; multiple: boolean }) {
  const { t } = useTranslation()
  const lang = useLang()
  const everyone = Math.max(...options.map(({ offered }) => offered ?? 0))
  const hintFor = (offered: number | null) => {
    if (offered === null) return t('results.fewOffered', { count: SMALLEST_GROUP })
    if (offered === 0) return t('results.notOffered')
    return offered < everyone ? t('results.since', { count: offered }) : null
  }
  return (
    <>
      <ul className={styles.bars}>
        {options.map(({ option, picked, offered }) => (
          <Bar
            key={option.id}
            label={readText(option.label, lang)}
            count={picked ?? 0}
            total={offered ?? 0}
            hint={hintFor(offered)}
          />
        ))}
      </ul>
      {multiple && <p className={styles.quiet}>{t('results.multiple')}</p>}
    </>
  )
}

type ScaleChartProps = {
  counts: readonly { value: number; count: number }[]
  average: number | null
  question: ScaleQuestion
}

function ScaleChart({ counts, average, question }: ScaleChartProps) {
  const { t } = useTranslation()
  const lang = useLang()
  const highest = Math.max(1, ...counts.map(({ count }) => count))
  return (
    <div>
      {average !== null && (
        <p className={styles.average}>
          <strong>{t('results.average', { value: formatAverage(average, lang) })}</strong>{' '}
          {t('results.of', { range: formatRange([question.min, question.max]) })}
        </p>
      )}
      <ol className={styles.columns}>
        {counts.map(({ value, count }) => (
          <li key={value} aria-label={`${value}: ${count}`}>
            <span className={styles.columnCount}>{count}</span>
            <span className={styles.column} style={{ blockSize: `${(count / highest) * 112}px` }} />
            <span className={styles.columnValue}>{value}</span>
          </li>
        ))}
      </ol>
      <p className={styles.ends}>
        <span>{readText(question.lowLabel, lang)}</span>
        <span>{readText(question.highLabel, lang)}</span>
      </p>
    </div>
  )
}

const FIRST_COMMENTS = 4

function Comments({ comments }: { comments: readonly Comment[] }) {
  const { t } = useTranslation()
  const lang = useLang()
  const [all, setAll] = useState(false)
  // Newest first, with the ones written in the reader's language on top.
  const sorted = comments
    .toReversed()
    .toSorted((a, b) => Number(b.lang === lang) - Number(a.lang === lang))
  const shown = all ? sorted : sorted.slice(0, FIRST_COMMENTS)
  return (
    <>
      <ul className={styles.comments}>
        {shown.map(({ responseId, version, lang: written, text }) => (
          <li key={responseId}>
            <p lang={written} dir="auto">
              {text}
            </p>
            <bdi>v{version}</bdi>
          </li>
        ))}
      </ul>
      {shown.length < sorted.length && (
        <button
          type="button"
          className={controls.button}
          onClick={() => {
            setAll(true)
          }}
        >
          {t('results.showAll', { count: sorted.length - shown.length })}
        </button>
      )}
    </>
  )
}
