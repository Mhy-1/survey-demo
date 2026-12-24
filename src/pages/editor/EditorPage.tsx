import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { Denied, NotFound } from '../../app/Messages'
import { newId, store, useLang, useStore } from '../../app/store'
import { SurveyBand } from '../../app/SurveyBand'
import { usePageTitle } from '../../app/usePageTitle'
import { useSurvey } from '../../app/useSurvey'
import { contentProblems } from '../../domain/authoring'
import { addQuestion, restoreQuestion, writeText } from '../../domain/edit'
import { publishImpact } from '../../domain/impact'
import {
  findQuestion,
  latestVersion,
  readText,
  workingContent,
  type Content,
  type Survey,
} from '../../domain/model'
import { can } from '../../domain/policy'
import controls from '../../ui/controls.module.css'
import layout from '../../ui/layout.module.css'
import styles from './EditorPage.module.css'
import { QuestionCard } from './QuestionCard'
import { SidePanel } from './SidePanel'

export function EditorPage() {
  const survey = useSurvey()
  const { role } = useStore()
  if (!can(role, 'survey.edit')) return <Denied />
  const content = survey && workingContent(survey)
  return survey && content ? (
    <Editor key={survey.id} survey={survey} content={content} />
  ) : (
    <NotFound />
  )
}

function Editor({ survey, content }: { survey: Survey; content: Content }) {
  const { t } = useTranslation()
  const lang = useLang()
  const navigate = useNavigate()
  const live = latestVersion(survey)
  const impact = publishImpact(survey, content)
  const problems = contentProblems(content)
  const [openId, setOpenId] = useState(
    () =>
      impact.changes.flatMap(({ change }) =>
        'questionId' in change ? [change.questionId] : [],
      )[0],
  )
  const title = readText(content.title, lang) || t('home.untitled')
  usePageTitle(t('editor.page'), title)

  const edit = (change: (content: Content) => Content) => {
    store.editDraft(survey.id, change)
  }
  const removed = live?.content.questions.filter(({ id }) => !findQuestion(content, id)) ?? []

  const status = !live
    ? t('editor.firstDraft')
    : survey.draft
      ? t('editor.draftOf', { version: impact.nextVersion })
      : t('editor.noDraft', { version: live.number })

  return (
    <>
      <SurveyBand
        survey={survey}
        title={title}
        detail={`${status} ${t('editor.saved')}`}
        actions={
          survey.draft && (
            <button
              type="button"
              className={`${controls.button} ${controls.onCloth}`}
              onClick={() => {
                store.discardDraft(survey.id)
                if (!live) void navigate('/')
              }}
            >
              {t(live ? 'editor.discard' : 'editor.discardNew')}
            </button>
          )
        }
      />
      <div className={`${layout.wide} ${layout.desk} ${styles.columns}`}>
        <div>
          <section className={styles.about}>
            <p className={styles.language}>{t('editor.language')}</p>
            <label className={controls.field}>
              <span className={controls.label}>{t('editor.surveyTitle')}</span>
              <input
                className={controls.input}
                value={content.title[lang]}
                placeholder={readText(content.title, lang)}
                onChange={(event) => {
                  const { value } = event.target
                  edit((current) => ({ ...current, title: writeText(current.title, lang, value) }))
                }}
              />
            </label>
            <label className={controls.field}>
              <span className={controls.label}>{t('editor.surveyIntro')}</span>
              <textarea
                className={controls.input}
                rows={2}
                value={content.intro[lang]}
                placeholder={readText(content.intro, lang)}
                onChange={(event) => {
                  const { value } = event.target
                  edit((current) => ({ ...current, intro: writeText(current.intro, lang, value) }))
                }}
              />
            </label>
          </section>

          <h2 className={layout.sectionTitle}>{t('editor.questions')}</h2>
          <ol className={styles.questions}>
            {content.questions.map((question, index) => (
              <QuestionCard
                key={question.id}
                question={question}
                live={live && findQuestion(live.content, question.id)}
                index={index}
                questions={content.questions}
                changes={impact.changes.filter(
                  ({ change }) => 'questionId' in change && change.questionId === question.id,
                )}
                problems={problems.filter(({ questionId }) => questionId === question.id)}
                open={question.id === openId}
                onToggle={() => {
                  setOpenId(question.id === openId ? undefined : question.id)
                }}
                edit={edit}
              />
            ))}
          </ol>
          <button
            type="button"
            className={controls.button}
            onClick={() => {
              const id = newId()
              edit((current) => addQuestion(current, id))
              setOpenId(id)
            }}
          >
            {t('editor.addQuestion')}
          </button>

          {live && removed.length > 0 && (
            <section className={styles.removed}>
              <h2 className={layout.sectionTitle}>{t('editor.removedList')}</h2>
              <ul>
                {removed.map(({ id, title }) => (
                  <li key={id}>
                    <span>{readText(title, lang)}</span>
                    <button
                      type="button"
                      className={controls.button}
                      onClick={() => {
                        edit((current) => restoreQuestion(current, live.content, id))
                      }}
                    >
                      {t('editor.bringBack')}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <SidePanel
          survey={survey}
          content={content}
          impact={impact}
          problems={problems}
          onOpen={setOpenId}
        />
      </div>
    </>
  )
}
