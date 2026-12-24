import { useTranslation } from 'react-i18next'
import { useLang } from '../../app/store'
import { conditionOn } from '../../domain/edit'
import { readText, type Condition, type Question } from '../../domain/model'
import controls from '../../ui/controls.module.css'
import styles from './editor.module.css'

type ConditionEditorProps = {
  question: Question
  /** Only questions that come earlier can decide whether this one is shown. */
  earlier: readonly Question[]
  onChange: (question: Question) => void
}

export function ConditionEditor({ question, earlier, onChange }: ConditionEditorProps) {
  const { t } = useTranslation()
  const lang = useLang()
  const sources = earlier.filter(({ type }) => type !== 'text')
  const { showIf } = question
  const source = sources.find(({ id }) => id === showIf?.questionId)
  const set = (condition: Condition | null) => {
    onChange({ ...question, showIf: condition })
  }

  if (sources.length === 0 && !showIf) return null
  return (
    <fieldset className={styles.group}>
      <legend className={controls.label}>{t('editor.showIf')}</legend>
      <select
        className={controls.input}
        aria-label={t('editor.showIf')}
        value={source?.id ?? (showIf ? 'broken' : '')}
        onChange={(event) => {
          const next = sources.find(({ id }) => id === event.target.value)
          set(next ? conditionOn(next) : null)
        }}
      >
        <option value="">{t('editor.always')}</option>
        {showIf && !source && (
          <option value="broken" disabled>
            …
          </option>
        )}
        {sources.map(({ id, title }) => (
          <option key={id} value={id}>
            {t('editor.whenQuestion', { title: readText(title, lang) })}
          </option>
        ))}
      </select>
      {showIf && source && <ConditionValue condition={showIf} source={source} onChange={set} />}
    </fieldset>
  )
}

type ConditionValueProps = {
  condition: Condition
  source: Question
  onChange: (condition: Condition | null) => void
}

function ConditionValue({ condition, source, onChange }: ConditionValueProps) {
  const { t } = useTranslation()
  const lang = useLang()

  if ('options' in source) {
    const anyOf = condition.kind === 'choice' ? condition.anyOf : []
    return (
      <div role="group" aria-label={t('editor.whenAny')}>
        <p className={styles.when}>{t('editor.whenAny')}</p>
        <div className={styles.values}>
          {source.options.map(({ id, label }) => (
            <label key={id} className={controls.check}>
              <input
                type="checkbox"
                checked={anyOf.includes(id)}
                onChange={(event) => {
                  const known = source.options.map((option) => option.id)
                  const picked = known.filter((option) =>
                    option === id ? event.target.checked : anyOf.includes(option),
                  )
                  onChange({ kind: 'choice', questionId: source.id, anyOf: picked })
                }}
              />
              {readText(label, lang)}
            </label>
          ))}
        </div>
      </div>
    )
  }

  if (source.type === 'yesno') {
    const equals = condition.kind === 'yesno' && condition.equals
    return (
      <label className={styles.inline}>
        <span className={styles.when}>{t('editor.whenIs')}</span>
        <select
          className={controls.input}
          value={String(equals)}
          onChange={(event) => {
            onChange({
              kind: 'yesno',
              questionId: source.id,
              equals: event.target.value === 'true',
            })
          }}
        >
          <option value="true">{t('respond.yes')}</option>
          <option value="false">{t('respond.no')}</option>
        </select>
      </label>
    )
  }

  if (source.type !== 'scale') return null
  const current =
    condition.kind === 'scale'
      ? condition
      : ({ kind: 'scale', questionId: source.id, op: 'atMost', value: source.min } as const)
  return (
    <div className={styles.inline} role="group" aria-label={t('editor.whenIs')}>
      <span className={styles.when}>{t('editor.whenIs')}</span>
      <select
        className={controls.input}
        aria-label={t('editor.whenIs')}
        value={current.op}
        onChange={(event) => {
          onChange({ ...current, op: event.target.value === 'atLeast' ? 'atLeast' : 'atMost' })
        }}
      >
        <option value="atLeast">{t('editor.atLeast')}</option>
        <option value="atMost">{t('editor.atMost')}</option>
      </select>
      <select
        className={controls.input}
        aria-label={t('editor.scale')}
        value={current.value}
        onChange={(event) => {
          onChange({ ...current, value: Number(event.target.value) })
        }}
      >
        {Array.from({ length: source.max - source.min + 1 }, (_, i) => source.min + i).map(
          (value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ),
        )}
      </select>
    </div>
  )
}
