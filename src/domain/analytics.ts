import { changesTo, compareQuestions, levelOf, type QuestionChange } from './compare'
import { answerStates, type AnswerState } from './logic'
import {
  findVersion,
  versionContent,
  type Answer,
  type Lang,
  type Option,
  type Question,
  type Response,
  type Survey,
} from './model'
import {
  buildSeries,
  newestDefinition,
  questionIds,
  seriesOfVersion,
  versionsOffering,
  type Series,
} from './series'

/** Everyone who answered a version in the series, split by what happened to this question. */
type Base = {
  readonly answered: number
  readonly blank: number
  readonly hidden: number
}

export type OptionCount = {
  readonly option: Option
  readonly picked: number
  /** People who answered while this option was on offer. The honest denominator. */
  readonly offered: number
}

export type Comment = {
  readonly responseId: string
  readonly version: number
  readonly lang: Lang
  readonly text: string
}

export type Outcome =
  | {
      readonly type: 'choice'
      readonly multiple: boolean
      readonly options: readonly OptionCount[]
    }
  | {
      readonly type: 'scale'
      readonly counts: readonly { readonly value: number; readonly count: number }[]
      readonly average: number | null
    }
  | { readonly type: 'yesno'; readonly yes: number; readonly no: number }
  | { readonly type: 'text'; readonly comments: readonly Comment[] }

type SeriesNote = { readonly version: number; readonly change: QuestionChange }

export type SeriesSummary = {
  readonly series: Series
  /** The newest wording in this series. */
  readonly question: Question
  readonly base: Base
  readonly outcome: Outcome
  /** Changes inside the series that did not split it. */
  readonly notes: readonly SeriesNote[]
  /** Why this result cannot be added to the live one, or to the last one if the question is gone. */
  readonly apartBecause: readonly QuestionChange[]
}

export type QuestionSummary = {
  readonly questionId: string
  /** The series that is live now. Null once a question has been removed. */
  readonly current: SeriesSummary | null
  readonly earlier: readonly SeriesSummary[]
  /** Responses to versions that did not contain this question at all. */
  readonly notAsked: number
}

/** Versions whose answers stay out of a question's numbers, by question id. */
export type LeftOut = ReadonlyMap<string, ReadonlySet<number>>

type Given = { readonly response: Response; readonly answer: Answer }

function choiceOutcome(series: Series, given: readonly Given[], multiple: boolean): Outcome {
  const newest = newestDefinition(series).question
  const order = 'options' in newest ? newest.options : []

  return {
    type: 'choice',
    multiple,
    options: order.map(({ id, label }) => ({
      option: { id, label },
      picked: given.filter(
        ({ answer }) =>
          (answer.type === 'single' && answer.option === id) ||
          (answer.type === 'multiple' && answer.options.includes(id)),
      ).length,
      offered: given.filter(({ response }) =>
        versionsOffering(series, id).includes(response.version),
      ).length,
    })),
  }
}

function outcomeOf(series: Series, question: Question, given: readonly Given[]): Outcome {
  switch (question.type) {
    case 'single':
    case 'multiple':
      return choiceOutcome(series, given, question.type === 'multiple')
    case 'scale': {
      const values = given.flatMap(({ answer }) => (answer.type === 'scale' ? [answer.value] : []))
      const steps = Array.from(
        { length: question.max - question.min + 1 },
        (_, i) => question.min + i,
      )
      return {
        type: 'scale',
        counts: steps.map((value) => ({ value, count: values.filter((v) => v === value).length })),
        average: values.length
          ? values.reduce((sum, value) => sum + value, 0) / values.length
          : null,
      }
    }
    case 'yesno': {
      const yes = given.filter(({ answer }) => answer.type === 'yesno' && answer.value).length
      return { type: 'yesno', yes, no: given.length - yes }
    }
    case 'text':
      return {
        type: 'text',
        comments: given.flatMap(({ response, answer }) =>
          answer.type === 'text'
            ? [
                {
                  responseId: response.id,
                  version: response.version,
                  lang: response.lang,
                  text: answer.text,
                },
              ]
            : [],
        ),
      }
  }
}

function notesOf(survey: Survey, questionId: string, series: Series): SeriesNote[] {
  return series.definitions.flatMap(({ version }, index) => {
    const previous = series.definitions[index - 1]
    const before = previous && findVersion(survey, previous.version)
    const after = findVersion(survey, version)
    if (!before || !after) return []
    return changesTo(questionId, before.content, after.content)
      .filter((change) => levelOf(change) !== 'breaking')
      .map((change) => ({ version, change }))
  })
}

function apart(series: Series, reference: Series): QuestionChange[] {
  if (series === reference) return []
  const [older, newer] = [newestDefinition(series), newestDefinition(reference)].toSorted(
    (a, b) => a.version - b.version,
  )
  if (!older || !newer) return []
  return compareQuestions(older.question, newer.question).filter(
    (change) => levelOf(change) === 'breaking',
  )
}

function summariseSeries(
  survey: Survey,
  questionId: string,
  series: Series,
  reference: Series,
  leftOut: LeftOut,
): SeriesSummary {
  const versions = new Set(
    series.definitions
      .map(({ version }) => version)
      .filter((version) => !leftOut.get(questionId)?.has(version)),
  )
  const { question } = newestDefinition(series)
  const responses = survey.responses.filter((response) => versions.has(response.version))

  const tally: Record<AnswerState, number> = { answered: 0, blank: 0, hidden: 0, absent: 0 }
  const given: Given[] = []
  for (const response of responses) {
    const { questions } = versionContent(survey, response)
    tally[answerStates(questions, response.answers)(questionId)] += 1
    const answer = response.answers[questionId]
    if (answer) given.push({ response, answer })
  }

  return {
    series,
    question,
    base: { answered: tally.answered, blank: tally.blank, hidden: tally.hidden },
    outcome: outcomeOf(series, question, given),
    notes: notesOf(survey, questionId, series),
    apartBecause: apart(series, reference),
  }
}

export function summarise(survey: Survey, leftOut: LeftOut = new Map()): QuestionSummary[] {
  const live = survey.versions.at(-1)
  return questionIds(survey.versions).map((questionId) => {
    const newestFirst = buildSeries(questionId, survey.versions).toSorted(
      (a, b) => newestDefinition(b).version - newestDefinition(a).version,
    )
    const current = live && seriesOfVersion(newestFirst, live.number)
    const summaries = newestFirst.map((series) =>
      summariseSeries(survey, questionId, series, newestFirst[0] ?? series, leftOut),
    )
    const askedIn = new Set(
      newestFirst.flatMap(({ definitions }) => definitions.map(({ version }) => version)),
    )
    return {
      questionId,
      current: summaries.find(({ series }) => series.index === current?.index) ?? null,
      earlier: summaries.filter(({ series }) => series.index !== current?.index),
      notAsked: survey.responses.filter(({ version }) => !askedIn.has(version)).length,
    }
  })
}
