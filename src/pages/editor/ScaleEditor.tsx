import { useTranslation } from 'react-i18next'
import { useLang } from '../../app/store'
import type { Range } from '../../domain/compare'
import { writeText } from '../../domain/edit'
import { readText, type ScaleQuestion } from '../../domain/model'
import { formatRange } from '../../i18n/format'
import controls from '../../ui/controls.module.css'
import styles from './editor.module.css'

const SCALES: readonly Range[] = [
  [1, 5],
  [1, 7],
  [0, 10],
]

type ScaleEditorProps = { question: ScaleQuestion; onChange: (question: ScaleQuestion) => void }

export function ScaleEditor({ question, onChange }: ScaleEditorProps) {
  const { t } = useTranslation()
  const lang = useLang()
  const key = ([min, max]: Range) => `${min}-${max}`

  const label = (side: 'lowLabel' | 'highLabel') => (
    <label className={controls.field}>
      <span className={controls.label}>{t(`editor.${side}`)}</span>
      <input
        className={controls.input}
        value={question[side][lang]}
        placeholder={readText(question[side], lang)}
        onChange={(event) => {
          onChange({ ...question, [side]: writeText(question[side], lang, event.target.value) })
        }}
      />
    </label>
  )

  return (
    <div className={styles.scale}>
      <label className={controls.field}>
        <span className={controls.label}>{t('editor.scale')}</span>
        <select
          className={controls.input}
          value={key([question.min, question.max])}
          onChange={(event) => {
            const range = SCALES.find((candidate) => key(candidate) === event.target.value)
            if (range) onChange({ ...question, min: range[0], max: range[1] })
          }}
        >
          {SCALES.map((range) => (
            <option key={key(range)} value={key(range)}>
              {formatRange(range)}
            </option>
          ))}
        </select>
      </label>
      {label('lowLabel')}
      {label('highLabel')}
    </div>
  )
}
