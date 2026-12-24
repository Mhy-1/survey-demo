import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { newId, useLang } from '../../app/store'
import { moveOption, writeText } from '../../domain/edit'
import { readText, type ChoiceQuestion } from '../../domain/model'
import controls from '../../ui/controls.module.css'
import { Icon } from '../../ui/Icon'
import styles from './editor.module.css'

type OptionsEditorProps = { question: ChoiceQuestion; onChange: (question: ChoiceQuestion) => void }

export function OptionsEditor({ question, onChange }: OptionsEditorProps) {
  const { t } = useTranslation()
  const lang = useLang()
  const list = useRef<HTMLUListElement>(null)
  const { options } = question
  const iconButton = `${controls.button} ${controls.icon} ${controls.quiet}`

  return (
    <fieldset className={styles.group}>
      <legend className={controls.label}>{t('editor.options')}</legend>
      <ul ref={list} className={styles.options}>
        {options.map((option, index) => {
          const name = t('editor.option', { number: index + 1 })
          return (
            <li key={option.id}>
              <input
                className={controls.input}
                aria-label={name}
                value={option.label[lang]}
                placeholder={readText(option.label, lang) || name}
                onChange={(event) => {
                  const label = writeText(option.label, lang, event.target.value)
                  onChange({
                    ...question,
                    options: options.with(index, { ...option, label }),
                  })
                }}
              />
              <button
                type="button"
                className={iconButton}
                aria-label={`${t('editor.moveUp')}: ${name}`}
                disabled={index === 0}
                onClick={() => {
                  onChange(moveOption(question, option.id, -1))
                }}
              >
                <Icon name="up" />
              </button>
              <button
                type="button"
                className={iconButton}
                aria-label={t('editor.removeOption', {
                  option: readText(option.label, lang) || name,
                })}
                onClick={() => {
                  onChange({ ...question, options: options.filter(({ id }) => id !== option.id) })
                }}
              >
                <Icon name="close" />
              </button>
            </li>
          )
        })}
      </ul>
      <button
        type="button"
        className={controls.button}
        onClick={() => {
          const added = { id: newId(), label: { en: '', ar: '' } }
          onChange({ ...question, options: [...options, added] })
          requestAnimationFrame(() => {
            list.current?.querySelector<HTMLInputElement>('li:last-child input')?.focus()
          })
        }}
      >
        <Icon name="plus" />
        {t('editor.addOption')}
      </button>
    </fieldset>
  )
}
