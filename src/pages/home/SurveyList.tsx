import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useLang, useStore } from '../../app/store'
import { Swatch } from '../../cloth/Swatch'
import { compareContent } from '../../domain/compare'
import { latestVersion, readText, type Survey } from '../../domain/model'
import { can, type Role } from '../../domain/policy'
import controls from '../../ui/controls.module.css'
import layout from '../../ui/layout.module.css'
import styles from './SurveyList.module.css'

export function SurveyList() {
  const { workspace, role } = useStore()
  const canEdit = can(role, 'survey.edit')
  const surveys = workspace.surveys.filter((survey) => canEdit || survey.versions.length > 0)
  return (
    <ul className={styles.list}>
      {surveys.map((survey) => (
        <SurveyRow key={survey.id} survey={survey} role={role} />
      ))}
    </ul>
  )
}

function SurveyRow({ survey, role }: { survey: Survey; role: Role }) {
  const { t } = useTranslation()
  const lang = useLang()
  const canEdit = can(role, 'survey.edit')
  const live = latestVersion(survey)
  const named = live ?? survey.draft
  const title = (named && readText(named.content.title, lang)) || t('home.untitled')
  const changes =
    live && survey.draft ? compareContent(live.content, survey.draft.content).length : 0
  const base = `/surveys/${survey.id}`

  return (
    <li className={styles.row}>
      {can(role, 'responses.read') && <Swatch survey={survey} />}
      <div className={styles.about}>
        <h3>{title}</h3>
        <p>
          {live ? t('home.version', { version: live.number }) : t('home.neverPublished')}
          {live && <> · {t('home.responses', { count: survey.responses.length })}</>}
          {canEdit && changes > 0 && <> · {t('home.changes', { count: changes })}</>}
        </p>
      </div>
      <div className={layout.actions}>
        {canEdit && (
          <Link className={controls.button} to={`${base}/${changes > 0 ? 'publish' : 'edit'}`}>
            {t(changes > 0 ? 'home.review' : 'home.edit')}
          </Link>
        )}
        {live && (
          <>
            <Link className={controls.button} to={base}>
              {t(canEdit ? 'home.results' : 'home.sharedResults')}
            </Link>
            <Link
              className={canEdit ? controls.button : `${controls.button} ${controls.primary}`}
              to={`/survey/${survey.id}`}
            >
              {t('home.answer')}
            </Link>
          </>
        )}
      </div>
    </li>
  )
}
