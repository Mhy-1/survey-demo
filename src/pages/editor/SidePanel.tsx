import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useLang } from '../../app/store'
import type { ContentProblem } from '../../domain/authoring'
import type { PublishImpact } from '../../domain/impact'
import {
  findQuestion,
  latestVersion,
  readText,
  type Answers,
  type Content,
  type Survey,
} from '../../domain/model'
import { changeTitle } from '../../ui/changeText'
import controls from '../../ui/controls.module.css'
import { Icon } from '../../ui/Icon'
import { ImpactSummary } from '../../ui/ImpactSummary'
import { QuestionFields } from '../../ui/QuestionField'
import styles from './SidePanel.module.css'

type SidePanelProps = {
  survey: Survey
  content: Content
  impact: PublishImpact
  problems: readonly ContentProblem[]
  onOpen: (questionId: string) => void
}

export function SidePanel({ survey, content, impact, problems, onOpen }: SidePanelProps) {
  const { t } = useTranslation()
  const [previewing, setPreviewing] = useState(false)
  return (
    <aside className={styles.panel}>
      <div className={styles.switch} role="group">
        <button
          type="button"
          aria-pressed={!previewing}
          onClick={() => {
            setPreviewing(false)
          }}
        >
          {t('editor.changes')}
        </button>
        <button
          type="button"
          aria-pressed={previewing}
          onClick={() => {
            setPreviewing(true)
          }}
        >
          {t('editor.preview')}
        </button>
      </div>
      {previewing ? (
        <Preview content={content} />
      ) : (
        <Changes
          survey={survey}
          content={content}
          impact={impact}
          problems={problems}
          onOpen={onOpen}
        />
      )}
      {survey.draft && (
        <Link
          className={`${controls.button} ${controls.primary}`}
          to={`/surveys/${survey.id}/publish`}
        >
          {t('editor.review')}
        </Link>
      )}
    </aside>
  )
}

function Changes({ survey, content, impact, problems, onOpen }: SidePanelProps) {
  const { t } = useTranslation()
  const lang = useLang()
  const live = latestVersion(survey)?.content

  return (
    <div>
      <h2 className={styles.title}>{t('editor.impactTitle')}</h2>
      {!live && <p>{t('editor.impactFirst')}</p>}
      {live && impact.changes.length === 0 && <p>{t('editor.impactNone')}</p>}
      {impact.changes.length > 0 && <ImpactSummary impact={impact} />}
      {problems.length > 0 && (
        <p className={styles.problems}>
          <Icon name="warning" />
          {t('publish.blocked')} ({problems.length})
        </p>
      )}
      <ul className={styles.changes}>
        {impact.changes.map(({ change, level }, index) => {
          const id = 'questionId' in change ? change.questionId : null
          const before = id && live ? findQuestion(live, id) : undefined
          const after = id ? findQuestion(content, id) : undefined
          const question = after ?? before
          const name = question ? readText(question.title, lang) : ''
          const title = changeTitle(t, lang, change, before, after)
          return (
            <li key={index}>
              <span className={styles.level} data-level={level}>
                <Icon name={level} />
              </span>
              <div>
                {after && id ? (
                  <button
                    type="button"
                    onClick={() => {
                      onOpen(id)
                    }}
                  >
                    {title}
                  </button>
                ) : (
                  <span>{title}</span>
                )}
                <p>{name}</p>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function Preview({ content }: { content: Content }) {
  const { t } = useTranslation()
  const [answers, setAnswers] = useState<Answers>({})
  return (
    <div>
      <p className={styles.hint}>{t('editor.previewHint')}</p>
      <QuestionFields questions={content.questions} answers={answers} onChange={setAnswers} />
    </div>
  )
}
