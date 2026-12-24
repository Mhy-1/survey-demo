import { answersToKeep, visibleQuestionIds } from './logic'
import type { Answer, Answers, Question } from './model'

export type AnswerProblem = {
  readonly questionId: string
  readonly reason: 'required' | 'unknownQuestion' | 'hidden' | 'mismatch'
}

function fits(question: Question, answer: Answer): boolean {
  switch (question.type) {
    case 'single':
      return (
        answer.type === 'single' && question.options.some((option) => option.id === answer.option)
      )
    case 'multiple': {
      if (answer.type !== 'multiple') return false
      const known = new Set(question.options.map((option) => option.id))
      return (
        new Set(answer.options).size === answer.options.length &&
        answer.options.every((option) => known.has(option))
      )
    }
    case 'scale':
      return (
        answer.type === 'scale' &&
        Number.isInteger(answer.value) &&
        answer.value >= question.min &&
        answer.value <= question.max
      )
    case 'yesno':
    case 'text':
      return answer.type === question.type
  }
}

/** Checks a finished response against the version it was given to. */
export function answerProblems(questions: readonly Question[], answers: Answers): AnswerProblem[] {
  const visible = visibleQuestionIds(questions, answers)
  const kept = answersToKeep(questions, answers)
  const byId = new Map(questions.map((question) => [question.id, question]))

  const wrong = Object.entries(answers).flatMap(([questionId, answer]): AnswerProblem[] => {
    const question = byId.get(questionId)
    if (!question) return [{ questionId, reason: 'unknownQuestion' }]
    if (!visible.has(questionId)) return [{ questionId, reason: 'hidden' }]
    return fits(question, answer) ? [] : [{ questionId, reason: 'mismatch' }]
  })
  const missing = questions
    .filter((question) => question.required && visible.has(question.id) && !kept[question.id])
    .map((question): AnswerProblem => ({ questionId: question.id, reason: 'required' }))

  return [...wrong, ...missing]
}
