import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { store, useLang } from '../../app/store'
import { touchesWording } from '../../domain/compare'
import { replaceQuestion, restoreQuestion } from '../../domain/edit'
import type { ChangeImpact, QuestionImpact } from '../../domain/impact'
import {
  findQuestion,
  readText,
  type Content,
  type Lang,
  type Text,
  type Version,
} from '../../domain/model'
import { changeTitle, conditionText } from '../../ui/changeText'
import controls from '../../ui/controls.module.css'
import { Icon } from '../../ui/Icon'
import { LevelBadge } from '../../ui/LevelBadge'
import { MeaningChoice } from '../../ui/MeaningChoice'
import styles from './ChangeReview.module.css'
import type { ChangeGroup } from './groupChanges'

type ChangeReviewProps = {
  surveyId: string
  group: ChangeGroup
  live: Version
  content: Content
}

export function ChangeReview({ surveyId, group, live, content }: ChangeReviewProps) {
  const { t } = useTranslation()
  const lang = useLang()
  const { questionId, level, changes, outcome } = group
  const before = questionId ? findQuestion(live.content, questionId) : undefined
  const after = questionId ? findQuestion(content, questionId) : undefined
  const subject = after ?? before
  const heading = subject ? readText(subject.title, lang) : readText(content.title, lang)

  return (
    <li className={styles.review}>
      <div className={styles.head}>
        <h3>{heading || t('editor.emptyQuestion')}</h3>
        <LevelBadge level={level} />
      </div>
      <ul className={styles.changes}>
        {changes.map((item, index) => {
          const { change } = item
          const values = wordsBeforeAndAfter(t, lang, item, live.content, content)
          const consequence = consequenceOf(t, item, live.number)
          return (
            <li key={index}>
              <p className={styles.what}>{changeTitle(t, lang, change, before, after)}</p>
              {values && (
                <dl className={styles.values}>
                  <div>
                    <dt>{t('publish.was')}</dt>
                    <dd dir="auto">{values[0]}</dd>
                  </div>
                  <div>
                    <dt>{t('publish.becomes')}</dt>
                    <dd dir="auto">{values[1]}</dd>
                  </div>
                </dl>
              )}
              {consequence && <p>{consequence}</p>}
            </li>
          )
        })}
      </ul>

      {outcome && after && <p className={styles.outcome}>{outcomeText(t, outcome)}</p>}

      {before && after && changes.some(({ change }) => touchesWording(change)) && (
        <MeaningChoice
          question={after}
          live={before}
          onChange={(question) => {
            store.editDraft(surveyId, (current) => replaceQuestion(current, question))
          }}
        />
      )}
      {questionId && changes.some(({ change }) => change.kind !== 'sourceChanged') && (
        <button
          type="button"
          className={`${controls.button} ${controls.quiet} ${styles.undo}`}
          onClick={() => {
            store.editDraft(surveyId, (current) =>
              restoreQuestion(current, live.content, questionId),
            )
          }}
        >
          <Icon name="undo" />
          {t('editor.restore')}
        </button>
      )}
    </li>
  )
}

function outcomeText(t: TFunction, { kept, setAside, rejoined }: QuestionImpact): string {
  if (kept > 0) return t('effect.stays', { count: kept })
  const parts = [
    ...(setAside > 0 ? [t('effect.splits', { count: setAside })] : []),
    ...(rejoined > 0 ? [t('effect.rejoins', { count: rejoined })] : []),
  ]
  return parts.join(' ') || t('effect.noAnswers')
}

function consequenceOf(
  t: TFunction,
  { change, affected }: ChangeImpact,
  version: number,
): string | null {
  if (affected === null) return t('effect.audienceUnknown')
  switch (change.kind) {
    case 'questionAdded':
      return t('effect.questionAdded')
    case 'questionRemoved':
      return t('effect.questionRemoved', { count: affected })
    case 'optionAdded':
      return affected > 0 ? t('effect.optionAdded', { count: affected }) : null
    case 'optionRemoved':
    case 'optionReworded':
      return t('effect.chosen', { count: affected })
    case 'sourceChanged':
      return t('effect.sourceChanged')
    case 'audienceChanged':
      return t('effect.audienceChanged', { count: affected, version })
    default:
      return null
  }
}

/** Shows the language that changed, which may not be the one the page is in. */
function pair(before: Text, after: Text, lang: Lang): [string, string] {
  const other = lang === 'en' ? 'ar' : 'en'
  const shown = before[lang] === after[lang] ? other : lang
  return [before[shown] || '–', after[shown] || '–']
}

function wordsBeforeAndAfter(
  t: TFunction,
  lang: Lang,
  { change }: ChangeImpact,
  live: Content,
  draft: Content,
): [string, string] | null {
  if (change.kind === 'headingReworded') {
    const sameTitle = live.title.en === draft.title.en && live.title.ar === draft.title.ar
    return sameTitle ? pair(live.intro, draft.intro, lang) : pair(live.title, draft.title, lang)
  }
  if (!('questionId' in change)) return null
  const before = findQuestion(live, change.questionId)
  const after = findQuestion(draft, change.questionId)
  if (!before || !after) return null

  switch (change.kind) {
    case 'reworded':
      return pair(before.title, after.title, lang)
    case 'optionReworded': {
      const label = (question: typeof before) =>
        'options' in question
          ? question.options.find(({ id }) => id === change.optionId)?.label
          : undefined
      const [old, current] = [label(before), label(after)]
      return old && current ? pair(old, current, lang) : null
    }
    case 'scaleLabelsChanged': {
      if (before.type !== 'scale' || after.type !== 'scale') return null
      const low = pair(before.lowLabel, after.lowLabel, lang)
      const high = pair(before.highLabel, after.highLabel, lang)
      return [`${low[0]} / ${high[0]}`, `${low[1]} / ${high[1]}`]
    }
    case 'audienceChanged':
      return [
        conditionText(t, lang, before.showIf, live.questions),
        conditionText(t, lang, after.showIf, draft.questions),
      ]
    default:
      return null
  }
}
