import {
  summarise,
  type LeftOut,
  type OptionCount,
  type Outcome,
  type SeriesSummary,
} from './analytics'
import type { Survey } from './model'
import { can, SMALLEST_GROUP, type Role } from './policy'
import { versionsOffering } from './series'

/** Null stands for one to four people, a group too small to put a number on. */
type SharedBase = {
  readonly answered: number
  readonly blank: number | null
  readonly hidden: number | null
}

export type SharedOption =
  OptionCount | (Pick<OptionCount, 'option'> & { readonly picked: null; readonly offered: null })

export type SharedOutcome =
  | Exclude<Outcome, { type: 'choice' }>
  | {
      readonly type: 'choice'
      readonly multiple: boolean
      readonly options: readonly SharedOption[]
    }
  | { readonly type: 'tooFew' }
  | { readonly type: 'private' }

export type SharedSeries = Omit<SeriesSummary, 'base' | 'outcome'> & {
  /** Null when the whole result is withheld. */
  readonly base: SharedBase | null
  readonly outcome: SharedOutcome
  /** Versions people have answered whose answers are not in these numbers yet. */
  readonly uncounted: readonly number[]
}

export type SharedQuestion = {
  readonly questionId: string
  readonly current: SharedSeries | null
  readonly earlier: readonly SharedSeries[]
  readonly notAsked: number | null
}

const isSmall = (people: number) => people > 0 && people < SMALLEST_GROUP
const withoutSmall = (people: number) => (isSmall(people) ? null : people)

/** Questions that decide, in at least one version, who is shown another question. */
function sourcesIn({ versions }: Survey): ReadonlySet<string> {
  const conditions = versions.flatMap(({ content }) => content.questions.map((q) => q.showIf))
  return new Set(conditions.flatMap((condition) => (condition ? [condition.questionId] : [])))
}

/**
 * Hiding one small number is not enough: the rest add up to a known total and give
 * it back. So every version behind it leaves the whole result. Taking a version out
 * can make another group small, hence the loop.
 *
 * Conditions tie results together, because who was shown a question says how they
 * answered the one before it. So a question loses the versions its source has lost.
 * And where the two cover different versions, subtraction gives the source's answers
 * in the versions between, so a source only counts versions with enough answers.
 */
function versionsToLeaveOut(survey: Survey): LeftOut {
  const answered = new Set(survey.responses.map(({ version }) => version))
  const leftOut = new Map<string, Set<number>>()
  let changed = true

  const leaveOut = (questionId: string, version: number) => {
    const versions = leftOut.get(questionId) ?? new Set()
    if (!answered.has(version) || versions.has(version)) return
    leftOut.set(questionId, versions.add(version))
    changed = true
  }

  for (const questionId of sourcesIn(survey)) {
    for (const { number } of survey.versions) {
      const people = survey.responses.filter(
        ({ version, answers }) => version === number && questionId in answers,
      ).length
      if (isSmall(people)) leaveOut(questionId, number)
    }
  }

  while (changed) {
    changed = false
    const withheld = new Map<string, Set<number>>()

    for (const { questionId, current, earlier } of summarise(survey, leftOut)) {
      for (const { series, base, outcome } of current ? [current, ...earlier] : earlier) {
        const options = outcome.type === 'choice' ? outcome.options : []
        for (const { option, offered } of options) {
          if (!isSmall(offered)) continue
          for (const version of versionsOffering(series, option.id)) leaveOut(questionId, version)
        }
        const hidden = withheld.get(questionId) ?? new Set(leftOut.get(questionId))
        if (base.answered < SMALLEST_GROUP) {
          for (const { version } of series.definitions) hidden.add(version)
        }
        withheld.set(questionId, hidden)
      }
    }

    for (const { number, content } of survey.versions) {
      for (const { id, showIf } of content.questions) {
        if (showIf && withheld.get(showIf.questionId)?.has(number)) leaveOut(id, number)
      }
    }
  }
  return leftOut
}

function share(summary: SeriesSummary, leftOut: ReadonlySet<number>): SharedSeries {
  const { series, base, outcome } = summary
  if (base.answered < SMALLEST_GROUP) {
    return { ...summary, base: null, outcome: { type: 'tooFew' }, uncounted: [] }
  }

  const shareOption = (count: OptionCount): SharedOption => {
    const { option, offered } = count
    const isWithheld =
      offered === 0 && versionsOffering(series, option.id).some((version) => leftOut.has(version))
    return isWithheld ? { option, picked: null, offered: null } : count
  }
  const shareOutcome = (): SharedOutcome => {
    if (outcome.type === 'text') return { type: 'private' }
    if (outcome.type !== 'choice') return outcome
    return { ...outcome, options: outcome.options.map(shareOption) }
  }
  return {
    ...summary,
    base: {
      answered: base.answered,
      blank: withoutSmall(base.blank),
      hidden: withoutSmall(base.hidden),
    },
    outcome: shareOutcome(),
    uncounted: series.definitions
      .map(({ version }) => version)
      .filter((version) => leftOut.has(version)),
  }
}

/** The results as a role may read them. Pages get their numbers here and nowhere else. */
export function resultsFor(role: Role, survey: Survey): SharedQuestion[] {
  if (can(role, 'responses.read')) {
    const whole = (summary: SeriesSummary): SharedSeries => ({ ...summary, uncounted: [] })
    return summarise(survey).map(({ current, earlier, ...question }) => ({
      ...question,
      current: current && whole(current),
      earlier: earlier.map(whole),
    }))
  }

  const leftOut = versionsToLeaveOut(survey)
  return summarise(survey, leftOut).map(({ questionId, current, earlier, notAsked }) => {
    const versions = leftOut.get(questionId) ?? new Set()
    return {
      questionId,
      current: current && share(current, versions),
      earlier: earlier.map((summary) => share(summary, versions)),
      notAsked: withoutSmall(notAsked),
    }
  })
}
