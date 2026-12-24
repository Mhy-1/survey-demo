import type { Answer, Answers, Condition, Question } from './model'

export type AnswerState = 'answered' | 'blank' | 'hidden' | 'absent'

function isAnswered(answer: Answer | undefined): answer is Answer {
  if (!answer) return false
  if (answer.type === 'text') return answer.text.trim() !== ''
  if (answer.type === 'multiple') return answer.options.length > 0
  return true
}

function meets(condition: Condition, answer: Answer | undefined): boolean {
  if (!isAnswered(answer)) return false
  switch (condition.kind) {
    case 'choice':
      if (answer.type === 'single') return condition.anyOf.includes(answer.option)
      if (answer.type === 'multiple') {
        return answer.options.some((option) => condition.anyOf.includes(option))
      }
      return false
    case 'yesno':
      return answer.type === 'yesno' && answer.value === condition.equals
    case 'scale':
      if (answer.type !== 'scale') return false
      return condition.op === 'atLeast'
        ? answer.value >= condition.value
        : answer.value <= condition.value
  }
}

/**
 * Walks the questions in order. A condition can only see questions that came
 * earlier and are themselves visible, so hiding one question also hides
 * everything that depended on it.
 */
export function visibleQuestionIds(
  questions: readonly Question[],
  answers: Answers,
): ReadonlySet<string> {
  const visible = new Set<string>()
  for (const { id, showIf } of questions) {
    if (!showIf || (visible.has(showIf.questionId) && meets(showIf, answers[showIf.questionId]))) {
      visible.add(id)
    }
  }
  return visible
}

/** Drops blanks and anything the respondent typed before a later choice hid the question. */
export function answersToKeep(questions: readonly Question[], answers: Answers): Answers {
  const visible = visibleQuestionIds(questions, answers)
  return Object.fromEntries(
    Object.entries(answers).filter(([id, answer]) => visible.has(id) && isAnswered(answer)),
  )
}

/**
 * Why a question has no answer matters: left blank, hidden by a condition and
 * not part of that version are three different things.
 */
export function answerStates(
  questions: readonly Question[],
  answers: Answers,
): (questionId: string) => AnswerState {
  const visible = visibleQuestionIds(questions, answers)
  const present = new Set(questions.map((question) => question.id))
  return (questionId) => {
    if (!present.has(questionId)) return 'absent'
    if (!visible.has(questionId)) return 'hidden'
    return isAnswered(answers[questionId]) ? 'answered' : 'blank'
  }
}
