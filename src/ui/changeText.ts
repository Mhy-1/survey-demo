import type { TFunction } from 'i18next'
import type { ContentChange, QuestionChange } from '../domain/compare'
import { readText, type Condition, type Lang, type Question } from '../domain/model'
import { formatRange } from '../i18n/format'

function optionLabel(question: Question | undefined, id: string, lang: Lang): string {
  const option =
    question && 'options' in question && question.options.find((candidate) => candidate.id === id)
  return option ? readText(option.label, lang) : id
}

export function changeTitle(
  t: TFunction,
  lang: Lang,
  change: ContentChange | QuestionChange,
  before: Question | undefined,
  after: Question | undefined,
): string {
  switch (change.kind) {
    case 'optionRemoved':
      return t('change.optionRemoved', { option: optionLabel(before, change.optionId, lang) })
    case 'optionAdded':
    case 'optionReworded':
      return t(`change.${change.kind}`, { option: optionLabel(after, change.optionId, lang) })
    case 'typeChanged':
      return t('change.typeChanged', { from: t(`type.${change.from}`), to: t(`type.${change.to}`) })
    case 'scaleChanged':
      return t('change.scaleChanged', {
        from: formatRange(change.from),
        to: formatRange(change.to),
      })
    default:
      return t(`change.${change.kind}`)
  }
}

/** Reads a condition out loud: 'Only after "Where do you work?" when the answer is: At home'. */
export function conditionText(
  t: TFunction,
  lang: Lang,
  condition: Condition | null,
  questions: readonly Question[],
): string {
  if (!condition) return t('editor.always')
  const source = questions.find(({ id }) => id === condition.questionId)
  const title = source ? readText(source.title, lang) : '…'
  const value = () => {
    switch (condition.kind) {
      case 'choice':
        return condition.anyOf
          .map((id) => optionLabel(source, id, lang))
          .join(lang === 'ar' ? '، ' : ', ')
      case 'yesno':
        return t(condition.equals ? 'respond.yes' : 'respond.no')
      case 'scale':
        return `${t(`editor.${condition.op}`)} ${condition.value}`
    }
  }
  return `${t('editor.whenQuestion', { title })}: ${value()}`
}
