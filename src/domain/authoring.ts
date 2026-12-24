import type { Condition, Content, Question } from './model'

export type ContentProblem = {
  readonly questionId: string | null
  readonly reason:
    | 'noTitle'
    | 'noQuestions'
    | 'emptyQuestion'
    | 'tooFewOptions'
    | 'emptyOption'
    | 'duplicateOption'
    | 'badScale'
    | 'conditionMissing'
    | 'conditionAfter'
    | 'conditionMismatch'
}

const isBlank = (text: { en: string; ar: string }) => !text.en.trim() && !text.ar.trim()

function optionProblem(question: Question): ContentProblem['reason'] | null {
  if (question.type === 'scale') return question.min < question.max ? null : 'badScale'
  if (question.type !== 'single' && question.type !== 'multiple') return null
  if (question.options.some(({ label }) => isBlank(label))) return 'emptyOption'
  if (question.options.length < 2) return 'tooFewOptions'
  const repeated = (['en', 'ar'] as const).some((lang) => {
    const labels = question.options.map(({ label }) => label[lang].trim().toLowerCase())
    const written = labels.filter(Boolean)
    return new Set(written).size !== written.length
  })
  return repeated ? 'duplicateOption' : null
}

function conditionProblem(
  condition: Condition,
  earlier: readonly Question[],
  all: readonly Question[],
): ContentProblem['reason'] | null {
  const source = earlier.find(({ id }) => id === condition.questionId)
  if (!source) {
    return all.some(({ id }) => id === condition.questionId) ? 'conditionAfter' : 'conditionMissing'
  }
  switch (condition.kind) {
    case 'choice': {
      if (source.type !== 'single' && source.type !== 'multiple') return 'conditionMismatch'
      const known = source.options.map(({ id }) => id)
      const valid = condition.anyOf.length > 0 && condition.anyOf.every((id) => known.includes(id))
      return valid ? null : 'conditionMismatch'
    }
    case 'yesno':
      return source.type === 'yesno' ? null : 'conditionMismatch'
    case 'scale':
      return source.type === 'scale' &&
        condition.value >= source.min &&
        condition.value <= source.max
        ? null
        : 'conditionMismatch'
  }
}

/** Reasons a draft cannot be published. These are errors, not changes to weigh up. */
export function contentProblems({ title, questions }: Content): ContentProblem[] {
  const problems: ContentProblem[] = []
  if (isBlank(title)) problems.push({ questionId: null, reason: 'noTitle' })
  if (questions.length === 0) problems.push({ questionId: null, reason: 'noQuestions' })

  questions.forEach((question, index) => {
    const reasons = [
      isBlank(question.title) ? 'emptyQuestion' : null,
      optionProblem(question),
      question.showIf && conditionProblem(question.showIf, questions.slice(0, index), questions),
    ] as const
    for (const reason of reasons) {
      if (reason) problems.push({ questionId: question.id, reason })
    }
  })
  return problems
}
