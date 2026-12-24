import {
  findQuestion,
  sameText,
  type ChoiceQuestion,
  type Condition,
  type Content,
  type Question,
  type QuestionType,
} from './model'

/**
 * safe      old and new answers mean the same thing
 * note      they can still be added up, but a reader has to know what changed
 * breaking  adding them up would give a wrong number
 */
export type Level = 'safe' | 'note' | 'breaking'

export type QuestionChange =
  | { readonly kind: 'reworded' }
  | { readonly kind: 'optionReworded'; readonly optionId: string }
  | { readonly kind: 'optionsReordered' }
  | { readonly kind: 'madeOptional' }
  | { readonly kind: 'madeRequired' }
  | { readonly kind: 'optionAdded'; readonly optionId: string }
  | { readonly kind: 'scaleLabelsChanged' }
  | { readonly kind: 'audienceChanged' }
  /** The condition is the same, but the question it depends on no longer selects the same people. */
  | { readonly kind: 'sourceChanged' }
  | { readonly kind: 'optionRemoved'; readonly optionId: string }
  | { readonly kind: 'typeChanged'; readonly from: QuestionType; readonly to: QuestionType }
  | { readonly kind: 'scaleChanged'; readonly from: Range; readonly to: Range }
  | { readonly kind: 'meaningChanged' }

export type ContentChange =
  | (QuestionChange & { readonly questionId: string })
  | { readonly kind: 'questionAdded'; readonly questionId: string; readonly required: boolean }
  | { readonly kind: 'questionRemoved'; readonly questionId: string }
  | { readonly kind: 'questionsReordered' }
  | { readonly kind: 'headingReworded' }

export type Range = readonly [min: number, max: number]

const LEVELS: Record<ContentChange['kind'], Level> = {
  headingReworded: 'safe',
  questionsReordered: 'safe',
  questionAdded: 'safe',
  reworded: 'safe',
  optionReworded: 'safe',
  optionsReordered: 'safe',
  madeOptional: 'safe',
  madeRequired: 'note',
  optionAdded: 'note',
  scaleLabelsChanged: 'note',
  audienceChanged: 'note',
  sourceChanged: 'note',
  optionRemoved: 'breaking',
  typeChanged: 'breaking',
  scaleChanged: 'breaking',
  meaningChanged: 'breaking',
  questionRemoved: 'breaking',
}

export function levelOf(change: ContentChange | QuestionChange): Level {
  if (change.kind === 'questionAdded' && change.required) return 'note'
  return LEVELS[change.kind]
}

export function worstLevel(changes: readonly (ContentChange | QuestionChange)[]): Level | null {
  const levels = new Set(changes.map(levelOf))
  return (['breaking', 'note', 'safe'] as const).find((level) => levels.has(level)) ?? null
}

/** Changes that touch words only, where the author has to judge whether the meaning moved. */
export function touchesWording(change: { readonly kind: ContentChange['kind'] }): boolean {
  return ['reworded', 'optionReworded', 'scaleLabelsChanged'].includes(change.kind)
}

function sameCondition(a: Condition | null, b: Condition | null): boolean {
  if (!a || !b) return a === b
  if (a.questionId !== b.questionId) return false
  if (a.kind === 'choice' && b.kind === 'choice') {
    return a.anyOf.length === b.anyOf.length && a.anyOf.every((id) => b.anyOf.includes(id))
  }
  if (a.kind === 'yesno' && b.kind === 'yesno') return a.equals === b.equals
  if (a.kind === 'scale' && b.kind === 'scale') return a.op === b.op && a.value === b.value
  return false
}

function compareOptions(before: ChoiceQuestion, after: ChoiceQuestion): QuestionChange[] {
  const old = new Map(before.options.map((option) => [option.id, option]))
  const current = new Set(after.options.map((option) => option.id))

  const removed = before.options.filter((option) => !current.has(option.id))
  const added = after.options.filter((option) => !old.has(option.id))
  const reworded = after.options.filter((option) => {
    const previous = old.get(option.id)
    return previous && !sameText(previous.label, option.label)
  })
  const orderBefore = before.options.filter((option) => current.has(option.id))
  const orderAfter = after.options.filter((option) => old.has(option.id))
  const moved = orderBefore.some((option, index) => option.id !== orderAfter[index]?.id)

  return [
    ...removed.map(({ id }): QuestionChange => ({ kind: 'optionRemoved', optionId: id })),
    ...added.map(({ id }): QuestionChange => ({ kind: 'optionAdded', optionId: id })),
    ...reworded.map(({ id }): QuestionChange => ({ kind: 'optionReworded', optionId: id })),
    ...(moved ? [{ kind: 'optionsReordered' } as const] : []),
  ]
}

function isChoice(question: Question): question is ChoiceQuestion {
  return question.type === 'single' || question.type === 'multiple'
}

/** Two definitions of the same question, older first. */
export function compareQuestions(before: Question, after: Question): QuestionChange[] {
  const changes: QuestionChange[] = []
  if (before.meaning !== after.meaning) changes.push({ kind: 'meaningChanged' })
  if (!sameText(before.title, after.title)) changes.push({ kind: 'reworded' })

  if (before.type !== after.type) {
    changes.push({ kind: 'typeChanged', from: before.type, to: after.type })
  } else if (isChoice(before) && isChoice(after)) {
    changes.push(...compareOptions(before, after))
  } else if (before.type === 'scale' && after.type === 'scale') {
    if (before.min !== after.min || before.max !== after.max) {
      changes.push({
        kind: 'scaleChanged',
        from: [before.min, before.max],
        to: [after.min, after.max],
      })
    }
    if (
      !sameText(before.lowLabel, after.lowLabel) ||
      !sameText(before.highLabel, after.highLabel)
    ) {
      changes.push({ kind: 'scaleLabelsChanged' })
    }
  }

  if (!sameCondition(before.showIf, after.showIf)) changes.push({ kind: 'audienceChanged' })
  if (before.required !== after.required) {
    changes.push({ kind: after.required ? 'madeRequired' : 'madeOptional' })
  }
  return changes
}

/** Whether answers to the older definition may be added to answers to the newer one. */
export function areComparable(before: Question, after: Question): boolean {
  return compareQuestions(before, after).every((change) => levelOf(change) !== 'breaking')
}

const shiftsAudience = (change: QuestionChange) =>
  levelOf(change) === 'breaking' ||
  change.kind === 'audienceChanged' ||
  change.kind === 'sourceChanged'

/** Changes to every question that both contents ask. */
function changesByQuestion(before: Content, after: Content): Map<string, QuestionChange[]> {
  const result = new Map<string, QuestionChange[]>()
  // Conditions only look back, so walking in order carries a shift down a chain of them.
  const shifted = new Set<string>()

  for (const question of after.questions) {
    const previous = findQuestion(before, question.id)
    if (!previous) continue
    const changes = compareQuestions(previous, question)
    const sameCondition = !changes.some(({ kind }) => kind === 'audienceChanged')
    if (sameCondition && question.showIf && shifted.has(question.showIf.questionId)) {
      changes.push({ kind: 'sourceChanged' })
    }
    if (changes.some(shiftsAudience)) shifted.add(question.id)
    result.set(question.id, changes)
  }
  return result
}

/** What happened to one question between two versions, the questions it depends on included. */
export function changesTo(questionId: string, before: Content, after: Content): QuestionChange[] {
  return changesByQuestion(before, after).get(questionId) ?? []
}

export function compareContent(before: Content, after: Content): ContentChange[] {
  const removed = before.questions.filter(({ id }) => !findQuestion(after, id))
  const kept = after.questions.filter(({ id }) => findQuestion(before, id))
  const orderBefore = before.questions.filter(({ id }) => findQuestion(after, id))
  const moved = kept.some((question, index) => question.id !== orderBefore[index]?.id)
  const reworded = !sameText(before.title, after.title) || !sameText(before.intro, after.intro)
  const changes = changesByQuestion(before, after)

  return [
    ...(reworded ? [{ kind: 'headingReworded' } as const] : []),
    ...(moved ? [{ kind: 'questionsReordered' } as const] : []),
    ...after.questions.flatMap(
      ({ id: questionId, required }): ContentChange[] =>
        changes.get(questionId)?.map((change) => ({ ...change, questionId })) ?? [
          { kind: 'questionAdded', questionId, required },
        ],
    ),
    ...removed.map(({ id }) => ({ kind: 'questionRemoved', questionId: id }) as const),
  ]
}
