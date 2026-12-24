import { worstLevel, type Level } from '../../domain/compare'
import type { ChangeImpact, PublishImpact, QuestionImpact } from '../../domain/impact'

export type ChangeGroup = {
  /** Null for changes to the survey as a whole. */
  readonly questionId: string | null
  readonly level: Level
  readonly changes: readonly ChangeImpact[]
  readonly outcome: QuestionImpact | undefined
}

const ORDER: readonly Level[] = ['breaking', 'note', 'safe']

/** One entry per question, the most serious first. */
export function groupChanges({ changes, questions }: PublishImpact): ChangeGroup[] {
  const byQuestion = Map.groupBy(changes, ({ change }) =>
    'questionId' in change ? change.questionId : null,
  )
  return [...byQuestion]
    .map(([questionId, items]): ChangeGroup => ({
      questionId,
      changes: items,
      level: worstLevel(items.map(({ change }) => change)) ?? 'safe',
      outcome: questions.find((question) => question.questionId === questionId),
    }))
    .toSorted((a, b) => ORDER.indexOf(a.level) - ORDER.indexOf(b.level))
}
