import { z } from 'zod'
import { answerProblems } from '../domain/answers'
import { contentProblems } from '../domain/authoring'
import type {
  Answer,
  Condition,
  Content,
  Draft,
  Option,
  Question,
  Response,
  Survey,
  Text,
  Version,
  Workspace,
} from '../domain/model'

// Zod would otherwise try to compile validators with eval, which the site's CSP forbids.
z.config({ jitless: true })

// z.toZod<T>() fails to compile if a schema and its domain type ever disagree.

const text = z.toZod<Text>()(z.object({ en: z.string(), ar: z.string() }).readonly())
const ids = z.array(z.string()).readonly()

const condition = z.toZod<Condition>()(
  z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('choice'), questionId: z.string(), anyOf: ids }).readonly(),
    z.object({ kind: z.literal('yesno'), questionId: z.string(), equals: z.boolean() }).readonly(),
    z
      .object({
        kind: z.literal('scale'),
        questionId: z.string(),
        op: z.enum(['atLeast', 'atMost']),
        value: z.int(),
      })
      .readonly(),
  ]),
)

const base = {
  id: z.string().min(1),
  title: text,
  required: z.boolean(),
  showIf: condition.nullable(),
  meaning: z.int(),
}
const option = z.toZod<Option>()(z.object({ id: z.string().min(1), label: text }).readonly())

const question = z.toZod<Question>()(
  z.discriminatedUnion('type', [
    z
      .object({
        ...base,
        type: z.enum(['single', 'multiple']),
        options: z.array(option).readonly(),
      })
      .readonly(),
    z
      .object({
        ...base,
        type: z.literal('scale'),
        min: z.int(),
        max: z.int(),
        lowLabel: text,
        highLabel: text,
      })
      .readonly(),
    z.object({ ...base, type: z.literal('yesno') }).readonly(),
    z.object({ ...base, type: z.literal('text') }).readonly(),
  ]),
)

const content = z.toZod<Content>()(
  z.object({ title: text, intro: text, questions: z.array(question).readonly() }).readonly(),
)
const version = z.toZod<Version>()(
  z.object({ number: z.int(), publishedAt: z.iso.datetime(), content }).readonly(),
)
const draft = z.toZod<Draft>()(z.object({ basedOn: z.int(), content }).readonly())

const answer = z.toZod<Answer>()(
  z.discriminatedUnion('type', [
    z.object({ type: z.literal('single'), option: z.string() }).readonly(),
    z.object({ type: z.literal('multiple'), options: ids }).readonly(),
    z.object({ type: z.literal('scale'), value: z.int() }).readonly(),
    z.object({ type: z.literal('yesno'), value: z.boolean() }).readonly(),
    z.object({ type: z.literal('text'), text: z.string() }).readonly(),
  ]),
)
const response = z.toZod<Response>()(
  z
    .object({
      id: z.string().min(1),
      version: z.int(),
      submittedAt: z.iso.datetime(),
      lang: z.enum(['en', 'ar']),
      answers: z.record(z.string(), answer).readonly(),
    })
    .readonly(),
)

const survey: z.ZodType<Survey> = z.object({
  id: z.string().min(1),
  versions: z.array(version).readonly(),
  draft: draft.nullable(),
  responses: z.array(response).readonly(),
})

const hasRepeats = (items: readonly { readonly id: string }[]) =>
  new Set(items.map(({ id }) => id)).size !== items.length

/** Shape alone is not enough: every answer must still fit the version it points at. */
function isConsistent({ versions, draft: pending, responses }: Survey): boolean {
  const contents = new Map(versions.map((item) => [item.number, item.content]))
  return (
    versions.every(
      (item, index) =>
        item.number === index + 1 &&
        contentProblems(item.content).length === 0 &&
        !hasRepeats(item.content.questions),
    ) &&
    (versions.length > 0 || pending !== null) &&
    (!pending || (pending.basedOn === versions.length && !hasRepeats(pending.content.questions))) &&
    !hasRepeats(responses) &&
    responses.every((item) => {
      const answered = contents.get(item.version)
      return answered && answerProblems(answered.questions, item.answers).length === 0
    })
  )
}

export const savedWorkspace: z.ZodType<Workspace> = z
  .object({ surveys: z.array(survey).readonly() })
  .refine(({ surveys }) => !hasRepeats(surveys) && surveys.every(isConsistent))
