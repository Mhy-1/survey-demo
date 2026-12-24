import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import styles from './cloth.module.css'

const middle = 'M1 11h26'

export function ClothKey() {
  const { t } = useTranslation()
  return (
    <div className={styles.key}>
      <p>{t('cloth.how')}</p>
      <ul className={styles.keyList}>
        <li>
          <Swatch>
            <path d={middle} className={styles.weft} />
            {[0, 2, 4].map((shade, index) => (
              <rect
                key={shade}
                x={3 + index * 8}
                y={2}
                width={6}
                height={18}
                rx={3}
                className={styles.stitch}
                data-shade={shade}
              />
            ))}
          </Swatch>
          {t('cloth.answered')}
        </li>
        <li>
          <Swatch>
            <path d={middle} className={styles.weft} />
            <rect x={11} y={9} width={6} height={4} rx={2} className={styles.blank} />
          </Swatch>
          {t('cloth.blank')}
        </li>
        <li>
          <Swatch>
            <path d={middle} className={styles.weft} />
          </Swatch>
          {t('cloth.hidden')}
        </li>
        <li>
          <Swatch>
            <path d={middle} className={styles.weft} />
            <circle cx={14} cy={11} r={4.5} className={styles.knot} />
          </Swatch>
          {t('cloth.knot')}
        </li>
        <li>
          <Swatch>
            <path d="M1 11h8m0-6v12" className={styles.cutEnd} />
            <path d="M27 11h-8m0-6v12" className={styles.cutEnd} data-hue="1" />
          </Swatch>
          {t('cloth.cut')}
        </li>
      </ul>
    </div>
  )
}

function Swatch({ children }: { children: ReactNode }) {
  return (
    <svg width={28} height={22} viewBox="0 0 28 22" data-hue="0" aria-hidden="true">
      {children}
    </svg>
  )
}
