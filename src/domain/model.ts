export type Lang = 'en' | 'ar'

/** Authored text. An empty string means that language has not been written yet. */
export type Text = Readonly<Record<Lang, string>>

export type Option = { readonly id: string; readonly label: Text }

export type Condition =
  | { readonly kind: 'choice'; readonly questionId: string; readonly anyOf: readonly string[] }
  | { readonly kind: 'yesno'; readonly questionId: string; readonly equals: boolean }
  | {
      readonly kind: 'scale'
      readonly questionId: string
      readonly op: 'atLeast' | 'atMost'
      readonly value: number
    }

type QuestionBase = {
  readonly id: string
  readonly title: Text
  readonly required: boolean
  readonly showIf: Condition | null
  /** Raised by the author when a rewording asks something different under the same id. */
  readonly meaning: number
}

export type ChoiceQuestion = QuestionBase & {
  readonly type: 'single' | 'multiple'
  readonly options: readonly Option[]
}
export type ScaleQuestion = QuestionBase & {
  readonly type: 'scale'
  readonly min: number
  readonly max: number
  readonly lowLabel: Text
  readonly highLabel: Text
}
type YesNoQuestion = QuestionBase & { readonly type: 'yesno' }
type TextQuestion = QuestionBase & { readonly type: 'text' }

export type Question = ChoiceQuestion | ScaleQuestion | YesNoQuestion | TextQuestion
export type QuestionType = Question['type']

export type Content = {
  readonly title: Text
  readonly intro: Text
  readonly questions: readonly Question[]
}

/** Published once, never edited afterwards. */
export type Version = {
  readonly number: number
  readonly publishedAt: string
  readonly content: Content
}

export type Draft = {
  /** The version this draft was started from. 0 for a survey that was never published. */
  readonly basedOn: number
  readonly content: Content
}

export type Answer =
  | { readonly type: 'single'; readonly option: string }
  | { readonly type: 'multiple'; readonly options: readonly string[] }
  | { readonly type: 'scale'; readonly value: number }
  | { readonly type: 'yesno'; readonly value: boolean }
  | { readonly type: 'text'; readonly text: string }

export type Answers = Readonly<Record<string, Answer>>

export type Response = {
  readonly id: string
  /** The version the respondent was reading, even if a newer one was live on arrival. */
  readonly version: number
  readonly submittedAt: string
  readonly lang: Lang
  readonly answers: Answers
}

export type Survey = {
  readonly id: string
  readonly versions: readonly Version[]
  readonly draft: Draft | null
  readonly responses: readonly Response[]
}

export type Workspace = { readonly surveys: readonly Survey[] }

export type Result<T, Reason extends string> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly reason: Reason }

export function readText(text: Text, lang: Lang): string {
  return text[lang] || text[lang === 'en' ? 'ar' : 'en']
}

export function sameText(a: Text, b: Text): boolean {
  return a.en === b.en && a.ar === b.ar
}

export function latestVersion(survey: Survey): Version | undefined {
  return survey.versions.at(-1)
}

export function findVersion(survey: Survey, number: number): Version | undefined {
  return survey.versions.find((version) => version.number === number)
}

/** The questions as this respondent saw them. */
export function versionContent(survey: Survey, response: Response): Content {
  const version = findVersion(survey, response.version)
  if (!version) throw new Error(`Response ${response.id} has no version ${response.version}`)
  return version.content
}

export function findQuestion(content: Content, id: string): Question | undefined {
  return content.questions.find((question) => question.id === id)
}

/** What the author sees: the draft when there is one, otherwise the live version. */
export function workingContent(survey: Survey): Content | undefined {
  return survey.draft?.content ?? latestVersion(survey)?.content
}
