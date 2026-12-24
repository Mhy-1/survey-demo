import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useLang } from '../app/store'
import { answerStates } from '../domain/logic'
import { readText, versionContent, type Response, type Survey } from '../domain/model'
import { formatDate } from '../i18n/format'
import { AnswerText } from '../ui/Answer'
import controls from '../ui/controls.module.css'
import { Icon } from '../ui/Icon'
import styles from './ResponseReader.module.css'

type ResponseReaderProps = {
  survey: Survey
  response: Response
  position: number
  total: number
  onMove: (position: number) => void
  onClose: () => void
}

export function ResponseReader({
  survey,
  response,
  position,
  total,
  onMove,
  onClose,
}: ResponseReaderProps) {
  const { t } = useTranslation()
  const lang = useLang()
  const dialog = useRef<HTMLDialogElement>(null)
  const { questions } = versionContent(survey, response)
  const stateOf = answerStates(questions, response.answers)
  const newer = survey.versions.find(({ number }) => number === response.version + 1)
  const late = newer && newer.publishedAt < response.submittedAt

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      className={styles.sheet}
      aria-labelledby="response-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current.close()
      }}
    >
      <div className={styles.body}>
        <header className={styles.header}>
          <h2 id="response-title">{t('response.title', { position: position + 1 })}</h2>
          <button
            type="button"
            className={`${controls.button} ${controls.icon} ${controls.quiet}`}
            aria-label={t('response.close')}
            onClick={() => dialog.current?.close()}
          >
            <Icon name="close" />
          </button>
        </header>
        <p className={styles.meta}>
          {t('response.meta', {
            version: response.version,
            date: formatDate(response.submittedAt, lang, 'long'),
            language: t(`response.language.${response.lang}`),
          })}
        </p>
        {late && <p className={styles.late}>{t('response.late', { version: newer.number })}</p>}
        <dl className={styles.answers}>
          {questions.map((question) => {
            const answer = response.answers[question.id]
            const state = stateOf(question.id)
            return (
              <div key={question.id}>
                <dt>{readText(question.title, lang)}</dt>
                {answer ? (
                  <dd>
                    <AnswerText question={question} answer={answer} />
                  </dd>
                ) : (
                  <dd className={styles.gap}>
                    {t(state === 'hidden' ? 'response.state.hidden' : 'response.state.blank')}
                  </dd>
                )}
              </div>
            )
          })}
        </dl>
        <p className={styles.meta}>{t('response.asAsked')}</p>
      </div>
      <footer className={styles.footer}>
        <button
          type="button"
          className={controls.button}
          disabled={position === 0}
          onClick={() => {
            onMove(position - 1)
          }}
        >
          {t('response.previous')}
        </button>
        <button
          type="button"
          className={controls.button}
          disabled={position === total - 1}
          onClick={() => {
            onMove(position + 1)
          }}
        >
          {t('response.next')}
        </button>
      </footer>
    </dialog>
  )
}
