import { useEffect, useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import type { Role } from '../domain/policy'
import { changeLanguage } from '../i18n'
import controls from '../ui/controls.module.css'
import layout from '../ui/layout.module.css'
import { Notices } from './Notices'
import styles from './Shell.module.css'
import { store, useLang, useStore } from './store'

const ROLES: readonly Role[] = ['admin', 'employee']

export function Shell({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const lang = useLang()
  const { role } = useStore()
  const { pathname } = useLocation()
  const main = useRef<HTMLElement>(null)
  const shown = useRef(pathname)

  // A new page in a single-page app is silent for screen readers unless focus moves to it.
  useEffect(() => {
    if (shown.current === pathname) return
    shown.current = pathname
    window.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <>
      <a className={styles.skip} href="#main">
        {t('app.skip')}
      </a>
      <header className={styles.header}>
        <div className={`${layout.wide} ${styles.bar}`}>
          <Link to="/" className={styles.brand}>
            <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
              <path d="M2 16h12M18 16h12" className={styles.brandWeft} />
              <rect x="5" y="4" width="5" height="22" rx="2.5" fill="#5f8fe0" />
              <rect x="13.5" y="7" width="5" height="22" rx="2.5" fill="#d3e2fc" />
              <rect x="22" y="4" width="5" height="22" rx="2.5" fill="#e2607a" />
            </svg>
            <span>{t('app.name')}</span>
          </Link>

          {!pathname.startsWith('/survey/') && (
            <fieldset className={styles.roles}>
              <legend className={layout.srOnly}>{t('app.viewAs')}</legend>
              {ROLES.map((option) => (
                <label key={option}>
                  <input
                    type="radio"
                    name="role"
                    checked={role === option}
                    onChange={() => {
                      store.setRole(option)
                    }}
                  />
                  <span>{t(`role.${option}`)}</span>
                </label>
              ))}
            </fieldset>
          )}

          <button
            type="button"
            className={styles.language}
            lang={lang === 'ar' ? 'en' : 'ar'}
            onClick={() => void changeLanguage(lang === 'ar' ? 'en' : 'ar')}
          >
            {t('app.switchLanguage')}
          </button>
        </div>
      </header>

      <main id="main" ref={main} tabIndex={-1}>
        <Notices />
        {children}
      </main>

      <footer className={styles.footer}>
        <div className={layout.wide}>
          <p>{t('app.footer')}</p>
          <button
            type="button"
            className={`${controls.button} ${controls.quiet}`}
            onClick={() => {
              store.resetSample()
              window.scrollTo(0, 0)
            }}
          >
            {t('app.reset')}
          </button>
          <a href="https://github.com/Mhy-1/survey-demo">{t('app.source')}</a>
        </div>
      </footer>
    </>
  )
}
