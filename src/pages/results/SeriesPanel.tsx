import { useTranslation } from 'react-i18next'
import { useLang } from '../../app/store'
import { hueOf, seriesLetter } from '../../cloth/hue'
import type { SharedSeries } from '../../domain/audience'
import { readText, sameText, type Question } from '../../domain/model'
import { SMALLEST_GROUP } from '../../domain/policy'
import { formatVersions } from '../../i18n/format'
import { changeTitle } from '../../ui/changeText'
import { OutcomeView } from './Outcome'
import styles from './results.module.css'
import { versionList } from './versions'

/** Which versions a result covers and what became of everyone who answered them. */
export function SeriesFacts({ result }: { result: SharedSeries }) {
  const { t } = useTranslation()
  const lang = useLang()
  const { series, base, uncounted } = result
  const versions = series.definitions
    .map(({ version }) => version)
    .filter((version) => !uncounted.includes(version))
  const covered = versionList(t, versions, lang)
  if (!base) return <p>{covered}</p>
  const { answered, blank, hidden } = base
  return (
    <p>
      {covered} · {t('results.base.answered', { count: answered })}
      {blank === null && <> · {t('results.base.fewBlank', { count: SMALLEST_GROUP })}</>}
      {blank !== null && blank > 0 && <> · {t('results.base.blank', { count: blank })}</>}
      {hidden === null && <> · {t('results.base.fewHidden', { count: SMALLEST_GROUP })}</>}
      {hidden !== null && hidden > 0 && <> · {t('results.base.hidden', { count: hidden })}</>}
    </p>
  )
}

type SeriesPanelProps = {
  result: SharedSeries
  /** Only needed when a question has more than one result. */
  heading: string | null
  /** The wording in the question's title. Shown again here only if this result used another one. */
  wording: Question
}

export function SeriesPanel({ result, heading, wording }: SeriesPanelProps) {
  const { t } = useTranslation()
  const lang = useLang()
  const { series, question, base, outcome, notes, uncounted } = result
  const definitionIn = (version: number, offset = 0) => {
    const index = series.definitions.findIndex((definition) => definition.version === version)
    return series.definitions[index + offset]?.question
  }

  return (
    <section className={styles.panel} data-series={hueOf(series.index)}>
      {heading && (
        <div className={styles.panelHead}>
          <span className={styles.letter} aria-hidden="true">
            {seriesLetter(series.index)}
          </span>
          <div>
            <h4>{heading}</h4>
            <SeriesFacts result={result} />
          </div>
        </div>
      )}
      {!sameText(question.title, wording.title) && (
        <p className={styles.wording}>
          {t('results.otherWording', { title: readText(question.title, lang) })}
        </p>
      )}

      {base?.answered === 0 ? (
        <p className={styles.quiet}>{t('results.none')}</p>
      ) : (
        <OutcomeView outcome={outcome} question={question} />
      )}
      {uncounted.length > 0 && (
        <p className={styles.uncounted}>
          {t('results.uncounted', {
            count: uncounted.length,
            list: formatVersions(uncounted, lang),
          })}
        </p>
      )}

      {notes.length > 0 && (
        <ul className={styles.notes}>
          {notes.map(({ version, change }) => (
            <li key={`${version}-${change.kind}-${'optionId' in change ? change.optionId : ''}`}>
              <strong>{t('results.noteIn', { version })}</strong>{' '}
              {changeTitle(t, lang, change, definitionIn(version, -1), definitionIn(version))}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
