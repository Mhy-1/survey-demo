import { useRef, useState, type SubmitEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { NotFound } from '../../app/Messages'
import { store, useLang } from '../../app/store'
import { usePageTitle } from '../../app/usePageTitle'
import { useSurvey } from '../../app/useSurvey'
import { answerProblems } from '../../domain/answers'
import { answersToKeep } from '../../domain/logic'
import {
  latestVersion,
  readText,
  type Answers,
  type Survey,
  type Version,
} from '../../domain/model'
import controls from '../../ui/controls.module.css'
import layout from '../../ui/layout.module.css'
import { QuestionFields } from '../../ui/QuestionField'
import styles from './RespondPage.module.css'

export function RespondPage() {
  const survey = useSurvey()
  const [round, setRound] = useState(0)
  const live = survey && latestVersion(survey)
  if (!survey || !live) return <NotFound />
  return (
    <Form
      key={`${survey.id}-${round}`}
      survey={survey}
      live={live}
      onAgain={() => {
        setRound(round + 1)
      }}
    />
  )
}

function Form({ survey, live, onAgain }: { survey: Survey; live: Version; onAgain: () => void }) {
  const { t } = useTranslation()
  const lang = useLang()
  // Fixed for as long as this form is open. A version published meanwhile does not replace it.
  const [opened] = useState(live)
  const [answers, setAnswers] = useState<Answers>({})
  const [missing, setMissing] = useState<ReadonlySet<string>>(new Set())
  const [failed, setFailed] = useState(false)
  const [sent, setSent] = useState<string | null>(null)
  const form = useRef<HTMLFormElement>(null)

  const { title, intro, questions } = opened.content
  usePageTitle(readText(title, lang))

  function send(event: SubmitEvent) {
    event.preventDefault()
    const problems = answerProblems(questions, answersToKeep(questions, answers))
    setMissing(new Set(problems.map(({ questionId }) => questionId)))
    if (problems.length > 0) {
      requestAnimationFrame(() => {
        form.current
          ?.querySelector<HTMLElement>('[data-missing="true"] :is(input, textarea)')
          ?.focus()
      })
      return
    }
    const result = store.submit(survey.id, {
      version: opened.number,
      publishedAt: opened.publishedAt,
      lang,
      answers,
    })
    if (result.ok) {
      setSent(result.value)
      window.scrollTo(0, 0)
    } else {
      setFailed(true)
    }
  }

  if (sent) {
    return (
      <div className={`${layout.narrow} ${styles.page}`} role="status">
        <h1>{t('respond.thanks')}</h1>
        <p className={styles.intro}>{t('respond.thanksHint', { version: opened.number })}</p>
        <div className={layout.actions}>
          <Link
            className={`${controls.button} ${controls.primary}`}
            to={`/surveys/${survey.id}?response=${sent}`}
          >
            {t('respond.seeResults')}
          </Link>
          <button type="button" className={controls.button} onClick={onAgain}>
            {t('respond.again')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={`${layout.narrow} ${styles.page}`}>
      <h1>{readText(title, lang)}</h1>
      <p className={styles.intro}>{readText(intro, lang)}</p>
      <p className={styles.version}>{t('respond.version', { version: opened.number })}</p>
      {live.number > opened.number && (
        <p className={styles.newer} role="status">
          {t('respond.newer', { version: opened.number })}
        </p>
      )}
      <form ref={form} noValidate onSubmit={send}>
        <QuestionFields
          questions={questions}
          answers={answers}
          missing={missing}
          onChange={(next) => {
            setAnswers(next)
            setMissing(new Set([...missing].filter((id) => !next[id] || next[id] === answers[id])))
          }}
        />
        <div className={styles.send}>
          <button type="submit" className={`${controls.button} ${controls.primary}`}>
            {t('respond.send')}
          </button>
          <p role="alert">
            {missing.size > 0 && t('respond.missingSummary', { count: missing.size })}
            {failed && t('respond.failed')}
          </p>
        </div>
      </form>
    </div>
  )
}
