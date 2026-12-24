import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { Denied, NotFound } from '../../app/Messages'
import { store, useLang, useStore } from '../../app/store'
import { SurveyBand } from '../../app/SurveyBand'
import { usePageTitle } from '../../app/usePageTitle'
import { useSurvey } from '../../app/useSurvey'
import { ClothExplorer } from '../../cloth/ClothExplorer'
import { contentProblems } from '../../domain/authoring'
import { publishImpact } from '../../domain/impact'
import { findQuestion, latestVersion, readText, type Draft, type Survey } from '../../domain/model'
import { can } from '../../domain/policy'
import controls from '../../ui/controls.module.css'
import { ImpactSummary } from '../../ui/ImpactSummary'
import layout from '../../ui/layout.module.css'
import { ChangeReview } from './ChangeReview'
import { groupChanges } from './groupChanges'
import styles from './PublishPage.module.css'

export function PublishPage() {
  const survey = useSurvey()
  const { role } = useStore()
  if (!can(role, 'survey.publish')) return <Denied />
  if (!survey) return <NotFound />
  return survey.draft ? (
    <Review survey={survey} draft={survey.draft} />
  ) : (
    <NothingToPublish survey={survey} />
  )
}

function NothingToPublish({ survey }: { survey: Survey }) {
  const { t } = useTranslation()
  const lang = useLang()
  const live = latestVersion(survey)
  const title = live ? readText(live.content.title, lang) : t('home.untitled')
  usePageTitle(t('publish.nothing'), title)
  return (
    <>
      <SurveyBand survey={survey} title={title} detail={t('publish.nothingHint')} />
      <div className={`${layout.wide} ${layout.desk} ${styles.nothing}`}>
        <h2 className={layout.sectionTitle}>{t('publish.nothing')}</h2>
        <Link
          className={`${controls.button} ${controls.primary}`}
          to={`/surveys/${survey.id}/edit`}
        >
          {t('results.edit')}
        </Link>
      </div>
    </>
  )
}

function Review({ survey, draft }: { survey: Survey; draft: Draft }) {
  const { t } = useTranslation()
  const lang = useLang()
  const navigate = useNavigate()
  const live = latestVersion(survey)
  // The version this review was opened against. Publishing is refused if it is no longer live.
  const [reviewed, setReviewed] = useState(live?.number ?? 0)
  const [outdated, setOutdated] = useState(false)

  const impact = publishImpact(survey, draft.content)
  const groups = groupChanges(impact)
  const splits = groups.filter(({ level }) => level === 'breaking')
  // Consent covers exactly the changes that were on screen. Any new one asks again.
  const consequences = JSON.stringify(splits)
  const [confirmed, setConfirmed] = useState<string | null>(null)
  const understood = confirmed === consequences
  const problems = contentProblems(draft.content)
  const title = readText(draft.content.title, lang) || t('home.untitled')
  usePageTitle(t('publish.page'), title)

  function publish() {
    const result = store.publish(survey.id, reviewed)
    if (result.ok) {
      void navigate(`/surveys/${survey.id}?published`)
      return
    }
    setOutdated(true)
    setReviewed(live?.number ?? 0)
  }

  return (
    <>
      <SurveyBand
        survey={survey}
        title={title}
        detail={t(live ? 'publish.pinned' : 'editor.firstDraft')}
      >
        {survey.responses.length > 0 && <ClothExplorer survey={survey} draft={draft.content} />}
      </SurveyBand>
      <div className={`${layout.wide} ${layout.desk} ${styles.columns}`}>
        <div>
          {outdated && (
            <p className={styles.outdated} role="alert">
              {t('publish.outdated')}
            </p>
          )}
          <h2 className={layout.srOnly}>{t(live ? 'editor.changes' : 'editor.questions')}</h2>
          {live ? (
            <ul>
              {groups.map((group) => (
                <ChangeReview
                  key={group.questionId ?? 'survey'}
                  surveyId={survey.id}
                  group={group}
                  live={live}
                  content={draft.content}
                />
              ))}
            </ul>
          ) : (
            <ol className={styles.first}>
              {draft.content.questions.map(({ id, title: text }) => (
                <li key={id}>{readText(text, lang) || t('editor.emptyQuestion')}</li>
              ))}
            </ol>
          )}
        </div>
        <aside className={styles.decision}>
          <h2>
            {live ? t('publish.title', { version: impact.nextVersion }) : t('publish.titleFirst')}
          </h2>
          {live && <ImpactSummary impact={impact} />}
          {problems.length > 0 && (
            <div className={styles.problems}>
              <h3>{t('publish.blocked')}</h3>
              <ul>
                {problems.map(({ questionId, reason }) => {
                  const question = questionId ? findQuestion(draft.content, questionId) : undefined
                  return (
                    <li key={`${questionId ?? ''}-${reason}`}>
                      {question && (
                        <strong>
                          {readText(question.title, lang) || t('editor.emptyQuestion')}
                        </strong>
                      )}{' '}
                      {t(`problem.${reason}`)}
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
          {splits.length > 0 && problems.length === 0 && (
            <label className={controls.check}>
              <input
                type="checkbox"
                checked={understood}
                onChange={(event) => {
                  setConfirmed(event.target.checked ? consequences : null)
                }}
              />
              {t('publish.confirm', { count: splits.length })}
            </label>
          )}
          <button
            type="button"
            className={`${controls.button} ${controls.primary}`}
            disabled={problems.length > 0 || (splits.length > 0 && !understood)}
            onClick={publish}
          >
            {t('publish.action', { version: impact.nextVersion })}
          </button>
          <Link className={controls.button} to={`/surveys/${survey.id}/edit`}>
            {t('publish.back')}
          </Link>
        </aside>
      </div>
    </>
  )
}
