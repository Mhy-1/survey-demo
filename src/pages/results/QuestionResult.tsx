import { useTranslation } from 'react-i18next'
import { useLang } from '../../app/store'
import type { SharedQuestion, SharedSeries } from '../../domain/audience'
import { readText } from '../../domain/model'
import { SMALLEST_GROUP } from '../../domain/policy'
import { newestDefinition } from '../../domain/series'
import { changeTitle } from '../../ui/changeText'
import { Icon } from '../../ui/Icon'
import styles from './results.module.css'
import { SeriesFacts, SeriesPanel } from './SeriesPanel'
import { versionList } from './versions'

export function QuestionResult({ result }: { result: SharedQuestion }) {
  const { t } = useTranslation()
  const lang = useLang()
  const { questionId, current, earlier, notAsked } = result
  const panels = current ? [current, ...earlier] : earlier
  const [lead] = panels
  if (!lead) return null
  const split = panels.length > 1

  return (
    <article className={styles.question} aria-labelledby={`q-${questionId}`}>
      <header>
        <h3 id={`q-${questionId}`}>{readText(lead.question.title, lang)}</h3>
        <p>{t(`type.${lead.question.type}`)}</p>
        {!split && <SeriesFacts result={lead} />}
        {notAsked === null && <p>{t('results.base.fewNotAsked', { count: SMALLEST_GROUP })}</p>}
        {notAsked !== null && notAsked > 0 && (
          <p>{t('results.base.notAsked', { count: notAsked })}</p>
        )}
        {panels.map(({ series, question, apartBecause }) =>
          apartBecause.map((change) => (
            <p key={`${series.index}-${change.kind}`} className={styles.reason}>
              <Icon name="breaking" />
              <span>
                {changeTitle(
                  t,
                  lang,
                  change,
                  ...olderFirst(series, question, lead.series, lead.question),
                )}
                {panels.length > 2 && (
                  <>
                    {' '}
                    (
                    {versionList(
                      t,
                      series.definitions.map(({ version }) => version),
                      lang,
                    )}
                    )
                  </>
                )}
              </span>
            </p>
          )),
        )}
      </header>
      <div className={styles.panels}>
        {panels.map((panel) => (
          <SeriesPanel
            key={panel.series.index}
            result={panel}
            heading={split ? t(panel === current ? 'results.current' : 'results.earlier') : null}
            wording={lead.question}
          />
        ))}
      </div>
    </article>
  )
}

/** Change texts name what was removed or added, so they need the two questions in order. */
function olderFirst(
  series: SharedSeries['series'],
  question: SharedSeries['question'],
  leadSeries: SharedSeries['series'],
  leadQuestion: SharedSeries['question'],
) {
  return newestDefinition(series).version < newestDefinition(leadSeries).version
    ? ([question, leadQuestion] as const)
    : ([leadQuestion, question] as const)
}
