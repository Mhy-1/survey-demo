import { changesTo, worstLevel, type QuestionChange } from '../domain/compare'
import { versionsAfterPublish } from '../domain/impact'
import { answerStates, type AnswerState } from '../domain/logic'
import {
  findQuestion,
  type Answer,
  type Content,
  type Question,
  type Response,
  type Survey,
} from '../domain/model'
import { buildSeries, newestDefinition, questionIds, seriesOfVersion } from '../domain/series'

/** How a question's thread crosses from the previous version into this one. */
type Joint = 'start' | 'same' | 'note' | 'cut' | 'rejoin' | 'gone'

type Stitch = {
  readonly state: AnswerState
  /** 0 to 1. Position of the answer on its scale or in its option list. */
  readonly shade: number
}

export type ClothCell = {
  /** Null where the question is not part of the version. */
  readonly series: number | null
  readonly joint: Joint
  readonly stitches: readonly Stitch[]
}

export type ClothRow = {
  readonly question: Question
  readonly retired: boolean
  readonly cells: readonly ClothCell[]
}

export type ClothColumn = {
  readonly version: number
  readonly publishedAt: string
  readonly planned: boolean
  readonly responses: readonly Response[]
}

export type Cloth = { readonly columns: readonly ClothColumn[]; readonly rows: readonly ClothRow[] }

function shadeOf(question: Question, answer: Answer): number {
  switch (answer.type) {
    case 'scale':
      return question.type === 'scale'
        ? (answer.value - question.min) / (question.max - question.min)
        : 0.5
    case 'single': {
      if (question.type !== 'single') return 0.5
      const index = question.options.findIndex(({ id }) => id === answer.option)
      return 1 - index / Math.max(1, question.options.length - 1)
    }
    case 'multiple':
      return question.type === 'multiple' ? answer.options.length / question.options.length : 0.5
    case 'yesno':
      return answer.value ? 1 : 0.25
    case 'text':
      return Math.min(1, 0.35 + answer.text.length / 90)
  }
}

/** Every response is a column, every question is a row. Pass a draft to see it as a planned version. */
export function weave(survey: Survey, draft?: Content): Cloth {
  const versions = draft ? versionsAfterPublish(survey, draft) : survey.versions
  const columns = versions.map((version): ClothColumn => ({
    version: version.number,
    publishedAt: version.publishedAt,
    planned: draft !== undefined && version === versions.at(-1),
    responses: survey.responses
      .filter((response) => response.version === version.number)
      .toSorted((a, b) => a.submittedAt.localeCompare(b.submittedAt)),
  }))

  const states = new Map(
    versions.flatMap((version, i) =>
      (columns[i]?.responses ?? []).map(
        (response) =>
          [response, answerStates(version.content.questions, response.answers)] as const,
      ),
    ),
  )

  const rows = questionIds(versions).flatMap((questionId): ClothRow[] => {
    const series = buildSeries(questionId, versions)
    const newest = series
      .flatMap(({ definitions }) => definitions)
      .toSorted((a, b) => a.version - b.version)
      .at(-1)
    if (!newest) return []

    const cells = versions.map(({ number, content }, i): ClothCell => {
      const question = findQuestion(content, questionId)
      const before = versions[i - 1]?.content
      const previous = before && findQuestion(before, questionId)
      if (!question) {
        return { series: null, joint: previous ? 'gone' : 'same', stitches: [] }
      }
      const home = seriesOfVersion(series, number)
      // One scale of shades per colour, so an answer keeps its shade when options are added.
      const newestInSeries = home ? newestDefinition(home).question : question
      return {
        series: home?.index ?? 0,
        joint:
          before && previous
            ? jointOf(
                changesTo(questionId, before, content),
                home?.definitions[0].version === number,
              )
            : 'start',
        stitches: (columns[i]?.responses ?? []).map((response) => {
          const answer = response.answers[questionId]
          return {
            state: states.get(response)?.(questionId) ?? 'absent',
            shade: answer ? shadeOf(newestInSeries, answer) : 0,
          }
        }),
      }
    })
    return [
      { question: newest.question, retired: newest.version !== versions.at(-1)?.number, cells },
    ]
  })

  return { columns, rows }
}

function jointOf(changes: readonly QuestionChange[], opensSeries: boolean): Joint {
  const level = worstLevel(changes)
  if (level === 'breaking') return opensSeries ? 'cut' : 'rejoin'
  return level === 'note' ? 'note' : 'same'
}
