import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { store, useStore } from '../../app/store'
import { usePageTitle } from '../../app/usePageTitle'
import { ClothExplorer } from '../../cloth/ClothExplorer'
import type { Survey } from '../../domain/model'
import { can } from '../../domain/policy'
import controls from '../../ui/controls.module.css'
import layout from '../../ui/layout.module.css'
import styles from './HomePage.module.css'
import { SurveyList } from './SurveyList'

export function HomePage() {
  const { t } = useTranslation()
  const { workspace, role } = useStore()
  const navigate = useNavigate()
  usePageTitle(t('app.surveys'))

  const [busiest] = workspace.surveys.toSorted((a, b) => b.responses.length - a.responses.length)
  const canEdit = can(role, 'survey.edit')

  return (
    <>
      <section className={layout.band}>
        <div className={layout.wide}>
          {canEdit ? (
            busiest && <Opening survey={busiest} />
          ) : (
            <div className={styles.employee}>
              <h1>{t('home.employeeTitle')}</h1>
              <p>{t('home.employeeLead')}</p>
            </div>
          )}
        </div>
      </section>
      <section className={`${layout.wide} ${layout.desk}`}>
        <div className={styles.listHead}>
          <h2 className={layout.sectionTitle}>{t('home.listTitle')}</h2>
          {canEdit && (
            <button
              type="button"
              className={controls.button}
              onClick={() => {
                const id = store.createSurvey()
                if (id) void navigate(`/surveys/${id}/edit`)
              }}
            >
              {t('home.newSurvey')}
            </button>
          )}
        </div>
        <SurveyList />
      </section>
    </>
  )
}

/** The question this project answers, asked on top of the answers it is about. */
function Opening({ survey }: { survey: Survey }) {
  const { t } = useTranslation()
  const base = `/surveys/${survey.id}`
  return (
    <>
      <div className={styles.opening}>
        <h1>{t('home.title')}</h1>
        <div>
          <p>
            {t('home.lead')} {survey.draft && t('home.draftWaiting')}
          </p>
          <div className={layout.actions}>
            <Link
              className={`${controls.button} ${controls.primary} ${controls.onCloth}`}
              to={survey.draft ? `${base}/publish` : `${base}/edit`}
            >
              {t(survey.draft ? 'home.seeImpact' : 'results.edit')}
            </Link>
            <Link className={`${controls.button} ${controls.onCloth}`} to={base}>
              {t('home.seeResults')}
            </Link>
          </div>
        </div>
      </div>
      <ClothExplorer survey={survey} />
    </>
  )
}
