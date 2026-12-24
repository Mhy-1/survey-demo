import { answerProblems } from './answers'
import { contentProblems } from './authoring'
import { compareContent } from './compare'
import { nextVersionNumber } from './impact'
import { answersToKeep } from './logic'
import {
  findVersion,
  latestVersion,
  type Answers,
  type Content,
  type Lang,
  type Response,
  type Result,
  type Survey,
  type Workspace,
} from './model'

export function newSurvey(id: string): Survey {
  const empty = { en: '', ar: '' }
  return {
    id,
    versions: [],
    draft: { basedOn: 0, content: { title: empty, intro: empty, questions: [] } },
    responses: [],
  }
}

/** A draft that no longer differs from the live version stops being a draft. */
export function saveDraft(survey: Survey, content: Content): Survey {
  const live = latestVersion(survey)
  if (live && compareContent(live.content, content).length === 0) return { ...survey, draft: null }
  return { ...survey, draft: { basedOn: live?.number ?? 0, content } }
}

export function publish(
  survey: Survey,
  basedOn: number,
  publishedAt: string,
): Result<Survey, 'noDraft' | 'outdated' | 'incomplete'> {
  const { draft } = survey
  const live = latestVersion(survey)?.number ?? 0
  if (basedOn !== live) return { ok: false, reason: 'outdated' }
  if (!draft) return { ok: false, reason: 'noDraft' }
  if (draft.basedOn !== live) return { ok: false, reason: 'outdated' }
  if (contentProblems(draft.content).length > 0) return { ok: false, reason: 'incomplete' }

  const version = { number: nextVersionNumber(survey), publishedAt, content: draft.content }
  return { ok: true, value: { ...survey, versions: [...survey.versions, version], draft: null } }
}

export type Submission = {
  readonly id: string
  readonly version: number
  /** With the number, identifies the version. A reset lets a number be used again. */
  readonly publishedAt: string
  readonly submittedAt: string
  readonly lang: Lang
  readonly answers: Answers
}

/** Checked against, and stored with, the version the respondent opened. */
export function submit(
  survey: Survey,
  { publishedAt, ...submission }: Submission,
): Result<Survey, 'unknownVersion' | 'invalid'> {
  const version = findVersion(survey, submission.version)
  if (version?.publishedAt !== publishedAt) return { ok: false, reason: 'unknownVersion' }

  const { questions } = version.content
  const answers = answersToKeep(questions, submission.answers)
  if (answerProblems(questions, answers).length > 0) return { ok: false, reason: 'invalid' }

  const response: Response = { ...submission, answers }
  return { ok: true, value: { ...survey, responses: [...survey.responses, response] } }
}

export function findSurvey(workspace: Workspace, id: string): Survey | undefined {
  return workspace.surveys.find((survey) => survey.id === id)
}

export function replaceSurvey(workspace: Workspace, survey: Survey): Workspace {
  return { surveys: workspace.surveys.map((old) => (old.id === survey.id ? survey : old)) }
}
