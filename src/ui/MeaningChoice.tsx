import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { Question } from '../domain/model'
import styles from './MeaningChoice.module.css'

type MeaningChoiceProps = {
  question: Question
  live: Question
  onChange: (question: Question) => void
}

/** A diff can see new words. Only the author can say whether they ask something new. */
export function MeaningChoice({ question, live, onChange }: MeaningChoiceProps) {
  const { t } = useTranslation()
  const name = useId()
  const same = question.meaning === live.meaning
  return (
    <fieldset className={styles.choice}>
      <legend>{t('meaning.question')}</legend>
      <label>
        <input
          type="radio"
          name={name}
          checked={same}
          onChange={() => {
            onChange({ ...question, meaning: live.meaning })
          }}
        />
        {t('meaning.same')}
      </label>
      <label>
        <input
          type="radio"
          name={name}
          checked={!same}
          onChange={() => {
            onChange({ ...question, meaning: live.meaning + 1 })
          }}
        />
        {t('meaning.different')}
      </label>
      <p>{t('meaning.hint')}</p>
    </fieldset>
  )
}
