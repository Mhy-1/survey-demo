import { answerStates } from './logic'
import {
  readText,
  versionContent,
  type Answer,
  type Lang,
  type Question,
  type Survey,
} from './model'
import { buildSeries, newestDefinition, questionIds } from './series'

/** Spreadsheets run cells that start with these as formulas, and respondents type free text. */
function cell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[",\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

function answerText(question: Question, answer: Answer, lang: Lang): string {
  const label = (id: string) => {
    const option =
      'options' in question && question.options.find((candidate) => candidate.id === id)
    return option ? readText(option.label, lang) : id
  }
  switch (answer.type) {
    case 'single':
      return label(answer.option)
    case 'multiple':
      return answer.options.map(label).join('; ')
    case 'scale':
      return String(answer.value)
    case 'yesno':
      return answer.value ? 'yes' : 'no'
    case 'text':
      return answer.text
  }
}

/**
 * One row per response and one column per comparable series, so nobody can
 * average a 1-5 scale with a 0-10 scale by accident. Gaps say why they are empty.
 */
export function toCsv(survey: Survey, lang: Lang): string {
  const columns = questionIds(survey.versions).flatMap((questionId) =>
    buildSeries(questionId, survey.versions).map((series) => ({
      questionId,
      versions: series.definitions.map(({ version }) => version),
      title: readText(newestDefinition(series).question.title, lang),
    })),
  )

  const header = [
    'response',
    'version',
    'submitted_at',
    'language',
    ...columns.map(({ title, versions }) => `${title} [v${versions.join(', v')}]`),
  ]
  const rows = survey.responses.map((response) => {
    const { questions } = versionContent(survey, response)
    const stateOf = answerStates(questions, response.answers)
    return [
      response.id,
      `v${response.version}`,
      response.submittedAt,
      response.lang,
      ...columns.map(({ questionId, versions }) => {
        const question = questions.find(({ id }) => id === questionId)
        if (!question || !versions.includes(response.version)) return '(not asked)'
        const answer = response.answers[questionId]
        if (answer) return answerText(question, answer, lang)
        return stateOf(questionId) === 'hidden' ? '(not shown)' : ''
      }),
    ]
  })
  return [header, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')
}
