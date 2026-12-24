import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { NotFound } from '../../app/Messages'
import { useLang, useStore } from '../../app/store'
import { SurveyBand } from '../../app/SurveyBand'
import { usePageTitle } from '../../app/usePageTitle'
import { useSurvey } from '../../app/useSurvey'
import { ClothExplorer } from '../../cloth/ClothExplorer'
import { resultsFor } from '../../domain/audience'
import { toCsv } from '../../domain/csv'
import { latestVersion, readText, type Survey } from '../../domain/model'
import { can, SMALLEST_GROUP } from '../../domain/policy'
import controls from '../../ui/controls.module.css'
import { download } from '../../ui/download'
import layout from '../../ui/layout.module.css'
import { QuestionResult } from './QuestionResult'
import styles from './ResultsPage.module.css'

export function ResultsPage() {
  const survey = useSurvey()
  const { role } = useStore()
  const readable = survey && (survey.versions.length > 0 || can(role, 'survey.edit'))
  return readable ? <Results survey={survey} /> : <NotFound />
}

function Results({ survey }: { survey: Survey }) {
  const { t } = useTranslation()
  const lang = useLang()
  const { role } = useStore()
  const [params] = useSearchParams()
  const results = useMemo(() => resultsFor(role, survey), [role, survey])
  const live = latestVersion(survey)
  const named = live ?? survey.draft
  const title = (named && readText(named.content.title, lang)) || t('home.untitled')
  usePageTitle(t('results.page'), title)

  const readsResponses = can(role, 'responses.read')
  const answered = survey.responses.length > 0
  const asked = results.filter(({ current }) => current)
  const retired = results.filter(({ current }) => !current)
  const justPublished = params.has('published') && live

  return (
    <>
      <SurveyBand
        survey={survey}
        title={title}
        detail={
          live
            ? t('results.intro', {
                responses: t('home.responses', { count: survey.responses.length }),
              })
            : t('home.neverPublished')
        }
        actions={
          <>
            {live && (
              <Link
                className={`${controls.button} ${controls.primary} ${controls.onCloth}`}
                to={`/survey/${survey.id}`}
              >
                {t(readsResponses ? 'results.answer' : 'home.answer')}
              </Link>
            )}
            {readsResponses && answered && (
              <button
                type="button"
                className={`${controls.button} ${controls.onCloth}`}
                onClick={() => {
                  // The byte order mark makes Excel read Arabic correctly.
                  download(`${survey.id}.csv`, 'text/csv', `\uFEFF${toCsv(survey, lang)}`)
                }}
              >
                {t('results.download')}
              </button>
            )}
          </>
        }
      >
        {justPublished && (
          <p className={styles.published} role="status">
            <strong>{t('results.published', { version: live.number })}</strong>{' '}
            {t('results.publishedNext')}
          </p>
        )}
        {readsResponses && answered && (
          <ClothExplorer survey={survey} highlight={params.get('response')} />
        )}
        {!readsResponses && answered && (
          <p className={styles.summaryOnly}>
            {t('results.summaryOnly', { count: SMALLEST_GROUP })}
          </p>
        )}
      </SurveyBand>

      <div className={`${layout.wide} ${layout.desk}`}>
        {!answered && (
          <div className={styles.empty}>
            <h2 className={layout.sectionTitle}>{t('results.empty')}</h2>
            <p>{live ? t('results.emptyHint') : t('home.neverPublished')}</p>
          </div>
        )}
        {answered && <h2 className={layout.srOnly}>{t('editor.questions')}</h2>}
        {answered &&
          asked.map((result) => <QuestionResult key={result.questionId} result={result} />)}
        {answered && retired.length > 0 && (
          <section className={styles.retired}>
            <h2 className={layout.sectionTitle}>{t('results.retired')}</h2>
            <p>{t('results.retiredHint')}</p>
            {retired.map((result) => (
              <QuestionResult key={result.questionId} result={result} />
            ))}
          </section>
        )}
      </div>
    </>
  )
}
