import { areComparable } from './compare'
import { findQuestion, type Question, type Version } from './model'

export type Definition = { readonly version: number; readonly question: Question }

/** Versions of one question whose answers can be added up. */
export type Series = {
  /** Order of first appearance. Stable, so a series keeps its colour when others are added. */
  readonly index: number
  readonly definitions: readonly [Definition, ...Definition[]]
}

/**
 * Comparability is checked against every definition already in a series, not
 * only against the previous version. A scale that goes 1-5, 0-10, 1-5 ends up
 * as two series: the last version rejoins the first.
 */
export function buildSeries(questionId: string, versions: readonly Version[]): Series[] {
  const series: Series[] = []

  for (const version of versions) {
    const question = findQuestion(version.content, questionId)
    if (!question) continue
    const definition: Definition = { version: version.number, question }

    const home = series
      .toSorted((a, b) => lastVersion(b) - lastVersion(a))
      .find((candidate) =>
        candidate.definitions.every((member) => areComparable(member.question, question)),
      )

    if (home) {
      series[home.index] = { ...home, definitions: [...home.definitions, definition] }
    } else {
      series.push({ index: series.length, definitions: [definition] })
    }
  }
  return series
}

export function newestDefinition({ definitions }: Series): Definition {
  return definitions.at(-1) ?? definitions[0]
}

function lastVersion(series: Series): number {
  return newestDefinition(series).version
}

/** Versions in which people could pick this option. */
export function versionsOffering({ definitions }: Series, optionId: string): number[] {
  return definitions
    .filter(
      ({ question }) =>
        'options' in question && question.options.some((option) => option.id === optionId),
    )
    .map(({ version }) => version)
}

export function seriesOfVersion(series: readonly Series[], version: number): Series | undefined {
  return series.find((candidate) =>
    candidate.definitions.some((definition) => definition.version === version),
  )
}

/** Every question ever asked: the newest version's order first, then the retired ones. */
export function questionIds(versions: readonly Version[]): string[] {
  const ids = versions
    .toReversed()
    .flatMap((version) => version.content.questions.map((question) => question.id))
  return [...new Set(ids)]
}
