import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink } from 'react-router'
import type { Survey } from '../domain/model'
import { can } from '../domain/policy'
import layout from '../ui/layout.module.css'
import styles from './SurveyBand.module.css'
import { useStore } from './store'

type SurveyBandProps = {
  survey: Survey
  /** The live title on the results, the draft's title where the draft is being worked on. */
  title: string
  detail: ReactNode
  actions?: ReactNode
  children?: ReactNode
}

/** The heading shared by a survey's pages, with the way between them. */
export function SurveyBand({ survey, title, detail, actions, children }: SurveyBandProps) {
  const { t } = useTranslation()
  const { role } = useStore()
  const base = `/surveys/${survey.id}`

  return (
    <section className={layout.band}>
      <div className={layout.wide}>
        <nav className={styles.tabs} aria-label={title}>
          <Link to="/">{t('app.surveys')}</Link>
          {can(role, 'survey.edit') && (
            <>
              <NavLink to={base} end>
                {t('results.page')}
              </NavLink>
              <NavLink to={`${base}/edit`}>{t('editor.page')}</NavLink>
              <NavLink to={`${base}/publish`}>{t('publish.page')}</NavLink>
            </>
          )}
        </nav>
        <div className={layout.heading}>
          <div>
            <h1>{title}</h1>
            <p>{detail}</p>
          </div>
          {actions && <div className={layout.actions}>{actions}</div>}
        </div>
        {children}
      </div>
    </section>
  )
}
