import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import controls from '../ui/controls.module.css'
import layout from '../ui/layout.module.css'
import styles from './Messages.module.css'
import { store } from './store'
import { usePageTitle } from './usePageTitle'

export function NotFound() {
  const { t } = useTranslation()
  usePageTitle(t('notFound.title'))
  return (
    <div className={`${layout.narrow} ${styles.message}`}>
      <h1>{t('notFound.title')}</h1>
      <p>{t('notFound.hint')}</p>
      <Link className={`${controls.button} ${controls.primary}`} to="/">
        {t('notFound.action')}
      </Link>
    </div>
  )
}

export function Crashed() {
  const { t } = useTranslation()
  usePageTitle(t('crashed.title'))
  return (
    <div className={`${layout.narrow} ${styles.message}`} role="alert">
      <h1>{t('crashed.title')}</h1>
      <p>{t('crashed.hint')}</p>
      <button
        type="button"
        className={`${controls.button} ${controls.primary}`}
        onClick={() => {
          store.resetSample()
          window.location.assign('/')
        }}
      >
        {t('app.reset')}
      </button>
    </div>
  )
}

export function Denied() {
  const { t } = useTranslation()
  usePageTitle(t('denied.title'))
  return (
    <div className={`${layout.narrow} ${styles.message}`}>
      <h1>{t('denied.title')}</h1>
      <p>{t('denied.hint')}</p>
      <button
        type="button"
        className={`${controls.button} ${controls.primary}`}
        onClick={() => {
          store.setRole('admin')
        }}
      >
        {t('denied.action')}
      </button>
    </div>
  )
}
