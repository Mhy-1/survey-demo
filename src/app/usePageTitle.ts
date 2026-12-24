import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

export function usePageTitle(...parts: string[]) {
  const { t } = useTranslation()
  const title = [...parts, t('app.name')].join(' · ')
  useEffect(() => {
    document.title = title
  }, [title])
}
