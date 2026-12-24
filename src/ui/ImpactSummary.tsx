import { useTranslation } from 'react-i18next'
import type { PublishImpact } from '../domain/impact'

/** The one-line answer to "what will this do to my results?" */
export function ImpactSummary({ impact }: { impact: PublishImpact }) {
  const { t } = useTranslation()
  const setAside = impact.questions.reduce((sum, question) => sum + question.setAside, 0)
  const rejoined = impact.questions.reduce((sum, question) => sum + question.rejoined, 0)
  if (setAside + rejoined === 0) return <p>{t('publish.summarySafe')}</p>
  return (
    <p>
      {setAside > 0 && t('publish.summarySetAside', { count: setAside })}{' '}
      {rejoined > 0 && t('publish.summaryRejoined', { count: rejoined })}
    </p>
  )
}
