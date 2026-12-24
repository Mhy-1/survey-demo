import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { useLang } from '../app/store'
import { visibleQuestionIds } from '../domain/logic'
import { readText, type Answer, type Answers, type Question } from '../domain/model'
import controls from './controls.module.css'
import styles from './QuestionField.module.css'

type QuestionFieldsProps = {
  questions: readonly Question[]
  answers: Answers
  /** Ids of questions to flag as missing an answer. */
  missing?: ReadonlySet<string>
  onChange: (answers: Answers) => void
}

/** The form itself. The public page and the editor preview render exactly this. */
export function QuestionFields({ questions, answers, missing, onChange }: QuestionFieldsProps) {
  const visible = visibleQuestionIds(questions, answers)
  return questions
    .filter(({ id }) => visible.has(id))
    .map((question) => (
      <QuestionField
        key={question.id}
        question={question}
        answer={answers[question.id]}
        missing={missing?.has(question.id) ?? false}
        onAnswer={(answer) => {
          onChange({ ...answers, [question.id]: answer })
        }}
      />
    ))
}

type QuestionFieldProps = {
  question: Question
  answer: Answer | undefined
  missing: boolean
  onAnswer: (answer: Answer) => void
}

function QuestionField({ question, answer, missing, onAnswer }: QuestionFieldProps) {
  const { t } = useTranslation()
  const lang = useLang()
  const id = useId()
  const title = readText(question.title, lang) || t('editor.emptyQuestion')
  const errorId = missing ? `${id}-error` : undefined

  const heading = (
    <>
      {title}
      <span className={styles.need}>
        {t(question.required ? 'respond.required' : 'respond.optional')}
      </span>
    </>
  )
  const error = missing && (
    <p id={errorId} className={styles.error}>
      {t('respond.missing')}
    </p>
  )

  if (question.type === 'text') {
    return (
      <div className={styles.field} data-missing={missing}>
        <label className={styles.title} htmlFor={id}>
          {heading}
        </label>
        {error}
        <textarea
          id={id}
          className={controls.input}
          dir="auto"
          rows={3}
          placeholder={t('respond.placeholder')}
          aria-invalid={missing}
          aria-describedby={errorId}
          value={answer?.type === 'text' ? answer.text : ''}
          onChange={(event) => {
            onAnswer({ type: 'text', text: event.target.value })
          }}
        />
      </div>
    )
  }

  return (
    <fieldset className={styles.field} data-missing={missing} aria-describedby={errorId}>
      <legend className={styles.title}>{heading}</legend>
      {error}
      <Choices question={question} answer={answer} name={id} onAnswer={onAnswer} />
    </fieldset>
  )
}

type ChoicesProps = {
  question: Exclude<Question, { type: 'text' }>
  answer: Answer | undefined
  name: string
  onAnswer: (answer: Answer) => void
}

function Choices({ question, answer, name, onAnswer }: ChoicesProps) {
  const { t } = useTranslation()
  const lang = useLang()

  // Keyed by what is chosen. Two options can carry the same text while a draft is being written.
  const radio = (key: string | number, label: string, checked: boolean, next: Answer) => (
    <label key={key}>
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={() => {
          onAnswer(next)
        }}
      />
      <span>{label}</span>
    </label>
  )

  switch (question.type) {
    case 'single':
      return (
        <div className={styles.options}>
          {question.options.map((option) =>
            radio(
              option.id,
              readText(option.label, lang),
              answer?.type === 'single' && answer.option === option.id,
              { type: 'single', option: option.id },
            ),
          )}
        </div>
      )
    case 'multiple': {
      const picked = answer?.type === 'multiple' ? answer.options : []
      return (
        <>
          <p className={styles.hint}>{t('respond.several')}</p>
          <div className={styles.options}>
            {question.options.map((option) => (
              <label key={option.id}>
                <input
                  type="checkbox"
                  checked={picked.includes(option.id)}
                  onChange={(event) => {
                    onAnswer({
                      type: 'multiple',
                      options: event.target.checked
                        ? [...picked, option.id]
                        : picked.filter((id) => id !== option.id),
                    })
                  }}
                />
                <span>{readText(option.label, lang)}</span>
              </label>
            ))}
          </div>
        </>
      )
    }
    case 'yesno':
      return (
        <div className={`${styles.options} ${styles.pair}`}>
          {radio('yes', t('respond.yes'), answer?.type === 'yesno' && answer.value, {
            type: 'yesno',
            value: true,
          })}
          {radio('no', t('respond.no'), answer?.type === 'yesno' && !answer.value, {
            type: 'yesno',
            value: false,
          })}
        </div>
      )
    case 'scale': {
      const steps = Array.from(
        { length: question.max - question.min + 1 },
        (_, i) => question.min + i,
      )
      return (
        <>
          <div className={styles.scale} data-long={steps.length > 7}>
            {steps.map((value) =>
              radio(value, String(value), answer?.type === 'scale' && answer.value === value, {
                type: 'scale',
                value,
              }),
            )}
          </div>
          <p className={styles.ends}>
            <span>{readText(question.lowLabel, lang)}</span>
            <span>{readText(question.highLabel, lang)}</span>
          </p>
        </>
      )
    }
  }
}
