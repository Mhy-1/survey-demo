import { useTranslation } from 'react-i18next'
import { useLang } from '../app/store'
import { readText } from '../domain/model'
import styles from './cloth.module.css'
import { seriesLetter } from './hue'
import type { Cloth, ClothCell } from './model'

/** The same facts as the picture, for screen readers and anyone who prefers numbers. */
export function ClothTable({ cloth }: { cloth: Cloth }) {
  const { t } = useTranslation()
  const lang = useLang()

  const describe = (cell: ClothCell) => {
    if (cell.series === null) return t('response.state.absent')
    const asked = cell.stitches.filter(({ state }) => state !== 'hidden').length
    const answered = cell.stitches.filter(({ state }) => state === 'answered').length
    return `${seriesLetter(cell.series)}: ${answered} / ${asked}`
  }

  return (
    <details className={styles.table}>
      <summary>{t('cloth.asTable')}</summary>
      <div
        className={styles.tableScroll}
        tabIndex={0}
        role="region"
        aria-label={t('cloth.countsOf')}
      >
        <table>
          <caption>
            {t('cloth.countsOf')}. {t('cloth.tableNote')}
          </caption>
          <thead>
            <tr>
              <th scope="col">{t('cloth.question')}</th>
              {cloth.columns.map(({ version }) => (
                <th key={version} scope="col">
                  <bdi>v{version}</bdi>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cloth.rows.map(({ question, cells }) => (
              <tr key={question.id}>
                <th scope="row">{readText(question.title, lang)}</th>
                {cells.map((cell, index) => (
                  <td key={index}>
                    <bdi>{describe(cell)}</bdi>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
