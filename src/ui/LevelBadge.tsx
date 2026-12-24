import { useTranslation } from 'react-i18next'
import type { Level } from '../domain/compare'
import { Icon } from './Icon'
import styles from './LevelBadge.module.css'

export function LevelBadge({ level }: { level: Level }) {
  const { t } = useTranslation()
  return (
    <span className={styles.badge} data-level={level}>
      <Icon name={level} size={18} />
      {t(`level.${level}`)}
    </span>
  )
}
