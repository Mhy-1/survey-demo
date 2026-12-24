import {
  areComparable,
  compareContent,
  compareQuestions,
  levelOf,
  type ContentChange,
  type Level,
} from './compare'
import { visibleQuestionIds } from './logic'
import {
  findQuestion,
  latestVersion,
  type Content,
  type Response,
  type Survey,
  type Version,
} from './model'
import { buildSeries, seriesOfVersion } from './series'

export type ChangeImpact = {
  readonly change: ContentChange
  readonly level: Level
  /**
   * Stored answers this change touches. For a changed condition, people who move in or
   * out, or null when the stored answers cannot tell.
   */
  readonly affected: number | null
}

export type QuestionImpact = {
  readonly questionId: string
  /** In the current result now, and still in it afterwards. */
  readonly kept: number
  /** In the current result now, in a separate series afterwards. */
  readonly setAside: number
  /** In an earlier series now, counted again because the question is comparable once more. */
  readonly rejoined: number
}

export type PublishImpact = {
  readonly nextVersion: number
  readonly changes: readonly ChangeImpact[]
  readonly questions: readonly QuestionImpact[]
}

export function nextVersionNumber(survey: Survey): number {
  return (latestVersion(survey)?.number ?? 0) + 1
}

/** The survey's history as it would look if this content went live. */
export function versionsAfterPublish(survey: Survey, content: Content): Version[] {
  return [...survey.versions, { number: nextVersionNumber(survey), publishedAt: '', content }]
}

/** Answers to one question in the series that contains the given version. */
function answersInSeries(
  survey: Survey,
  versions: readonly Version[],
  version: number,
  questionId: string,
): Response[] {
  const series = seriesOfVersion(buildSeries(questionId, versions), version)
  const members = new Set(series?.definitions.map((definition) => definition.version))
  return survey.responses.filter(
    (response) => members.has(response.version) && questionId in response.answers,
  )
}

/** Whether answers to the live version say who would meet the new condition. */
function canReplay(live: Content, content: Content, questionId: string): boolean {
  const seen = new Set<string>()
  let condition = findQuestion(content, questionId)?.showIf
  // An unfinished draft can hold conditions that point at each other, so stop on a repeat.
  while (condition && !seen.has(condition.questionId)) {
    seen.add(condition.questionId)
    const before = findQuestion(live, condition.questionId)
    const after = findQuestion(content, condition.questionId)
    if (!before || !after || !areComparable(before, after)) return false
    // Someone who was never asked this question has no answer to replay.
    if (compareQuestions(before, after).some(({ kind }) => kind === 'audienceChanged')) return false
    if (condition.kind === 'choice' && 'options' in before) {
      const offered = new Set(before.options.map(({ id }) => id))
      if (condition.anyOf.some((id) => !offered.has(id))) return false
    }
    condition = after.showIf
  }
  return true
}

function movedAudience(survey: Survey, live: Version, content: Content, questionId: string) {
  if (!canReplay(live.content, content, questionId)) return null
  return survey.responses.filter((response) => {
    if (response.version !== live.number) return false
    const before = visibleQuestionIds(live.content.questions, response.answers).has(questionId)
    const after = visibleQuestionIds(content.questions, response.answers).has(questionId)
    return before !== after
  }).length
}

function affectedBy(
  change: ContentChange,
  survey: Survey,
  live: Version,
  content: Content,
): number | null {
  if (change.kind === 'headingReworded' || change.kind === 'questionsReordered') return 0
  const { questionId } = change
  if (change.kind === 'questionAdded') return 0
  if (change.kind === 'questionRemoved') {
    return survey.responses.filter(({ answers }) => questionId in answers).length
  }
  if (change.kind === 'audienceChanged') return movedAudience(survey, live, content, questionId)

  const current = answersInSeries(survey, survey.versions, live.number, questionId)
  if (change.kind === 'optionRemoved' || change.kind === 'optionReworded') {
    return current.filter(({ answers }) => {
      const answer = answers[questionId]
      if (answer?.type === 'single') return answer.option === change.optionId
      return answer?.type === 'multiple' && answer.options.includes(change.optionId)
    }).length
  }
  return current.length
}

/**
 * Runs the same series rule the results use, with the draft added as if it
 * were already live. What the author is told before publishing and what the
 * results show afterwards therefore cannot drift apart.
 */
export function publishImpact(survey: Survey, content: Content): PublishImpact {
  const nextVersion = nextVersionNumber(survey)
  const live = latestVersion(survey)
  if (!live) return { nextVersion, changes: [], questions: [] }

  const future = versionsAfterPublish(survey, content)
  const changes = compareContent(live.content, content).map((change) => ({
    change,
    level: levelOf(change),
    affected: affectedBy(change, survey, live, content),
  }))

  const questions = live.content.questions.map(({ id }): QuestionImpact => {
    const before = answersInSeries(survey, survey.versions, live.number, id)
    const after = findQuestion(content, id) ? answersInSeries(survey, future, nextVersion, id) : []
    const kept = before.filter((response) => after.includes(response)).length
    return {
      questionId: id,
      kept,
      setAside: before.length - kept,
      rejoined: after.length - kept,
    }
  })

  return { nextVersion, changes, questions }
}
