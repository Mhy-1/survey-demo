import { useTranslation } from 'react-i18next'
import { newId, useLang } from '../../app/store'
import type { ContentProblem } from '../../domain/authoring'
import { touchesWording, worstLevel } from '../../domain/compare'
import {
  changeType,
  moveQuestion,
  removeQuestion,
  replaceQuestion,
  writeText,
} from '../../domain/edit'
import type { ChangeImpact } from '../../domain/impact'
import { readText, type Content, type Question, type QuestionType } from '../../domain/model'
import controls from '../../ui/controls.module.css'
import { Icon } from '../../ui/Icon'
import { LevelBadge } from '../../ui/LevelBadge'
import { MeaningChoice } from '../../ui/MeaningChoice'
import { ConditionEditor } from './ConditionEditor'
import { OptionsEditor } from './OptionsEditor'
import styles from './QuestionCard.module.css'
import { ScaleEditor } from './ScaleEditor'

const TYPES: readonly QuestionType[] = ['single', 'multiple', 'scale', 'yesno', 'text']

type QuestionCardProps = {
  question: Question
  live: Question | undefined
  index: number
  questions: readonly Question[]
  changes: readonly ChangeImpact[]
  problems: readonly ContentProblem[]
  open: boolean
  onToggle: () => void
  edit: (change: (content: Content) => Content) => void
}

export function QuestionCard(props: QuestionCardProps) {
  const { question, live, index, questions, changes, problems, open, onToggle, edit } = props
  const { t } = useTranslation()
  const lang = useLang()
  const level = worstLevel(changes.map(({ change }) => change))
  const replace = (next: Question) => {
    edit((content) => replaceQuestion(content, next))
  }

  /** Moving a card moves its DOM node, which drops focus. Put it back for keyboard users. */
  const move = (offset: -1 | 1, button: HTMLButtonElement) => {
    edit((content) => moveQuestion(content, question.id, offset))
    requestAnimationFrame(() => {
      button.focus()
    })
  }

  return (
    <li className={styles.card} data-open={open}>
      <h3>
        <button
          type="button"
          className={styles.summary}
          aria-expanded={open}
          aria-controls={`edit-${question.id}`}
          onClick={onToggle}
        >
          <span className={styles.number}>{index + 1}</span>
          <span className={styles.titles}>
            <span className={styles.title}>
              {readText(question.title, lang) || t('editor.emptyQuestion')}
            </span>
            <span className={styles.type}>
              {t(`type.${question.type}`)}
              {question.required && ` · ${t('editor.required')}`}
            </span>
          </span>
          {problems.length > 0 && (
            <span className={styles.problemMark}>
              <Icon name="warning" />
            </span>
          )}
          {level && <LevelBadge level={level} />}
          <span className={styles.chevron}>
            <Icon name="chevron" />
          </span>
        </button>
      </h3>

      {open && (
        <div id={`edit-${question.id}`} className={styles.editor}>
          {problems.map(({ reason }) => (
            <p key={reason} className={styles.problem}>
              <Icon name="warning" />
              {t(`problem.${reason}`)}
            </p>
          ))}

          <label className={controls.field}>
            <span className={controls.label}>{t('editor.question')}</span>
            <textarea
              className={`${controls.input} ${styles.titleInput}`}
              rows={1}
              value={question.title[lang]}
              placeholder={readText(question.title, lang)}
              onChange={(event) => {
                replace({ ...question, title: writeText(question.title, lang, event.target.value) })
              }}
            />
          </label>

          {live && changes.some(({ change }) => touchesWording(change)) && (
            <MeaningChoice question={question} live={live} onChange={replace} />
          )}

          <div className={styles.pair}>
            <label className={controls.field}>
              <span className={controls.label}>{t('editor.type')}</span>
              <select
                className={controls.input}
                value={question.type}
                onChange={(event) => {
                  const type = TYPES.find((candidate) => candidate === event.target.value)
                  if (type) replace(changeType(question, type, newId))
                }}
              >
                {TYPES.map((type) => (
                  <option key={type} value={type}>
                    {t(`type.${type}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className={controls.check}>
              <input
                type="checkbox"
                checked={question.required}
                onChange={(event) => {
                  replace({ ...question, required: event.target.checked })
                }}
              />
              {t('editor.required')}
            </label>
          </div>

          {(question.type === 'single' || question.type === 'multiple') && (
            <OptionsEditor question={question} onChange={replace} />
          )}
          {question.type === 'scale' && <ScaleEditor question={question} onChange={replace} />}
          <ConditionEditor
            question={question}
            earlier={questions.slice(0, index)}
            onChange={replace}
          />

          <div className={styles.tools}>
            <button
              type="button"
              className={`${controls.button} ${controls.icon}`}
              aria-label={t('editor.moveUp')}
              disabled={index === 0}
              onClick={(event) => {
                move(-1, event.currentTarget)
              }}
            >
              <Icon name="up" />
            </button>
            <button
              type="button"
              className={`${controls.button} ${controls.icon}`}
              aria-label={t('editor.moveDown')}
              disabled={index === questions.length - 1}
              onClick={(event) => {
                move(1, event.currentTarget)
              }}
            >
              <Icon name="down" />
            </button>
            {live && changes.some(({ change }) => change.kind !== 'sourceChanged') && (
              <button
                type="button"
                className={controls.button}
                onClick={() => {
                  replace(live)
                }}
              >
                <Icon name="undo" />
                {t('editor.restore')}
              </button>
            )}
            <button
              type="button"
              className={`${controls.button} ${controls.danger} ${styles.remove}`}
              onClick={() => {
                edit((content) => removeQuestion(content, question.id))
              }}
            >
              {t('editor.remove')}
            </button>
          </div>
        </div>
      )}
    </li>
  )
}
