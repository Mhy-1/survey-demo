import { describe, expect, it } from 'vitest'
import { sampleWorkspace } from '../sample'
import { seededRandom } from '../sample/random'
import { summarise } from './analytics'
import { resultsFor, type SharedQuestion, type SharedSeries } from './audience'
import { findSurvey, publish, saveDraft } from './commands'
import {
  choice,
  content,
  randomAnswers,
  randomEditor,
  scale,
  survey,
  text,
  yesno,
} from './fixtures'
import type { Answers, Content, Response, Survey } from './model'
import { SMALLEST_GROUP } from './policy'

function respond(target: Survey, version: number, ...given: Answers[]): Survey {
  const added = given.map((answers, index): Response => ({
    id: `r${target.responses.length + index}`,
    version,
    submittedAt: '2026-12-01T00:00:00.000Z',
    lang: 'en',
    answers,
  }))
  return { ...target, responses: [...target.responses, ...added] }
}

const times = <T>(count: number, value: T): T[] => Array.from({ length: count }, () => value)
const pickOne = (option: string): Answers => ({ q: { type: 'single', option } })

function resultOf(results: readonly SharedQuestion[], id: string): SharedSeries {
  const current = results.find(({ questionId }) => questionId === id)?.current
  if (!current) throw new Error(`No current result for ${id}`)
  return current
}
const forEmployee = (target: Survey, id = 'q') => resultOf(resultsFor('employee', target), id)

const picks = ({ outcome }: SharedSeries) =>
  outcome.type === 'choice'
    ? outcome.options.map(({ option, picked, offered }) => [option.id, picked, offered])
    : outcome.type

describe('the first answers after an option was added', () => {
  const sample = findSurvey(sampleWorkspace(), 'how-we-work')
  if (!sample) throw new Error('Missing sample survey')
  const live = publish(sample, 3, '2026-12-20T00:00:00.000Z')
  if (!live.ok) throw new Error(live.reason)
  const focus: Answers = { help: { type: 'multiple', options: ['quiet', 'focus'] } }
  const one = respond(live.value, 4, focus)

  it('stay out of every number an employee reads in that result', () => {
    const help = forEmployee(one, 'help')
    expect(help.base).toEqual({ answered: 84, blank: 28, hidden: 0 })
    expect(help.uncounted).toEqual([4])
    expect(picks(help)).toEqual([
      ['quiet', 37, 84],
      ['meetings', 49, 84],
      ['equipment', 44, 84],
      ['hours', 39, 84],
      ['focus', null, null],
    ])
  })

  it('are all there for an admin', () => {
    const help = resultOf(resultsFor('admin', one), 'help')
    expect(help.base).toEqual({ answered: 85, blank: 28, hidden: 0 })
    expect(help.uncounted).toEqual([])
    expect(picks(help)).toContainEqual(['focus', 1, 1])
  })

  it('count for everyone once five people have been offered the option', () => {
    const five = respond(live.value, 4, ...times(5, focus))
    const help = forEmployee(five, 'help')
    expect(help.uncounted).toEqual([])
    expect(picks(help)).toContainEqual(['focus', 5, 5])
  })

  it('leave an option that nobody was offered at zero, which is not a secret', () => {
    expect(picks(forEmployee(live.value, 'help'))).toContainEqual(['focus', 0, 0])
  })
})

describe('resultsFor an employee', () => {
  const ab = choice('q', ['a', 'b'])
  const abc = choice('q', ['a', 'b', 'c'])
  const abcd = choice('q', ['a', 'b', 'c', 'd'])

  it('leaves no way to subtract the hidden option from the total', () => {
    const target = respond(
      respond(survey(content(ab), content(abc)), 1, ...times(6, pickOne('a'))),
      2,
      pickOne('b'),
      pickOne('c'),
    )
    const result = forEmployee(target)
    expect(result.base?.answered).toBe(6)
    expect(picks(result)).toEqual([
      ['a', 6, 6],
      ['b', 0, 6],
      ['c', null, null],
    ])
  })

  it('looks again when leaving out one version makes another group small', () => {
    // c was offered to 3 + 3 people. Without version 3, which hides d, only 3 are left.
    const history = survey(content(ab), content(abc), content(abcd))
    const first = respond(history, 1, ...times(7, pickOne('a')))
    const second = respond(first, 2, ...times(3, pickOne('c')))
    const target = respond(second, 3, ...times(3, pickOne('d')))
    const result = forEmployee(target)
    expect(result.uncounted).toEqual([2, 3])
    expect(result.base?.answered).toBe(7)
  })

  it('withholds the whole result when fewer than five answers remain', () => {
    const target = respond(
      respond(survey(content(ab), content(abc)), 1, ...times(4, pickOne('a'))),
      2,
      pickOne('c'),
    )
    expect(forEmployee(target)).toMatchObject({ base: null, outcome: { type: 'tooFew' } })
  })

  it('leaves the same versions out of a question that depends on a withheld one', () => {
    // Who was shown the follow-up in version 2 would say what those people answered.
    const followUp = yesno('more', {
      showIf: { kind: 'choice', questionId: 'q', anyOf: ['a'] },
    })
    const yes: Answers = { ...pickOne('a'), more: { type: 'yesno', value: true } }
    const history = survey(content(ab, followUp), content(abc, followUp))
    const target = respond(respond(history, 1, ...times(6, yes)), 2, yes, pickOne('c'))
    expect(forEmployee(target, 'more')).toMatchObject({
      base: { answered: 6, hidden: 0 },
      uncounted: [2],
    })
  })

  describe('cannot subtract a question from the one it depends on', () => {
    // Who was shown "more" says how they answered "source", so the two must cover the same
    // people, or differ by a group that is large enough.
    const source = yesno('source', { required: true })
    const ifYes = { showIf: { kind: 'yesno', questionId: 'source', equals: true } } as const
    const said = (value: boolean, more: Answers = {}): Answers => ({
      source: { type: 'yesno', value },
      ...more,
    })
    const more = (option: string): Answers => ({ more: { type: 'single', option } })
    const six = [...times(6, said(true, more('a'))), ...times(6, said(false))]

    it('when the second question leaves out a version', () => {
      const history = survey(
        content(source, choice('more', ['a', 'b'], ifYes)),
        content(source, choice('more', ['a', 'b', 'c'], ifYes)),
      )
      const target = respond(respond(history, 1, ...six), 2, said(true, more('c')), said(false))
      expect(forEmployee(target, 'more').base).toEqual({ answered: 6, blank: 0, hidden: 6 })
      expect(forEmployee(target, 'source')).toMatchObject({
        base: { answered: 12 },
        outcome: { yes: 6, no: 6 },
        uncounted: [2],
      })
    })

    it('when the condition was dropped later', () => {
      const history = survey(
        content(source, choice('more', ['a', 'b'], ifYes)),
        content(source, choice('more', ['a', 'b'])),
      )
      const target = respond(respond(history, 1, ...six), 2, said(false, more('b')))
      expect(forEmployee(target, 'source')).toMatchObject({ outcome: { no: 6 }, uncounted: [2] })
    })

    it('when the second question was only added later', () => {
      const history = survey(
        content(source),
        content(source, choice('more', ['a', 'b'], ifYes)),
      )
      const target = respond(respond(history, 1, said(false)), 2, ...six)
      expect(forEmployee(target, 'source')).toMatchObject({ outcome: { no: 6 }, uncounted: [1] })
    })

    it('and counts a version again once five people have answered it', () => {
      const history = survey(
        content(source, choice('more', ['a', 'b'], ifYes)),
        content(source, choice('more', ['a', 'b', 'c'], ifYes)),
      )
      const target = respond(
        respond(history, 1, ...six),
        2,
        said(true, more('c')),
        ...times(4, said(false)),
      )
      expect(forEmployee(target, 'source')).toMatchObject({
        outcome: { yes: 7, no: 10 },
        uncounted: [],
      })
    })
  })

  it('puts no number on a small group of blanks or of people who were not shown it', () => {
    const questions = content(
      yesno('source'),
      scale('q', 1, 5, { showIf: { kind: 'yesno', questionId: 'source', equals: true } }),
    )
    const shown = (answers: Answers): Answers => ({
      source: { type: 'yesno', value: true },
      ...answers,
    })
    const target = respond(
      survey(questions),
      1,
      ...times(6, shown({ q: { type: 'scale', value: 4 } })),
      shown({}),
      { source: { type: 'yesno', value: false } },
    )
    expect(forEmployee(target).base).toEqual({ answered: 6, blank: null, hidden: null })
    expect(resultOf(resultsFor('admin', target), 'q').base).toEqual({
      answered: 6,
      blank: 1,
      hidden: 1,
    })
  })

  it('never passes on what people wrote', () => {
    const wrote: Answers = { q: { type: 'text', text: 'Hello' } }
    const target = respond(survey(content(text('q'))), 1, ...times(6, wrote))
    expect(forEmployee(target).outcome).toEqual({ type: 'private' })
  })
})

describe('after 400 random histories', () => {
  /** A survey edited and answered several times, often by only a handful of people. */
  function randomHistory(random: () => number, start: Content): Survey {
    const edit = randomEditor(random)
    const answer = (target: Survey, people: number): Survey => {
      const version = target.versions.at(-1)
      if (!version) return target
      const given = Array.from({ length: people }, () =>
        randomAnswers(random, version.content.questions),
      )
      return respond(target, version.number, ...given)
    }

    let current = answer(survey(start), Math.floor(random() * 14))
    for (let round = 0; round < 3; round += 1) {
      const live = current.versions.at(-1)
      if (!live) break
      const edits = Array.from({ length: 1 + Math.floor(random() * 3) })
      const draft = saveDraft(current, edits.reduce<Content>(edit, live.content))
      const next = publish(draft, live.number, '2027-01-01T00:00:00.000Z')
      if (next.ok) current = answer(next.value, Math.floor(random() * 9))
    }
    return current
  }

  const random = seededRandom(2027)
  const starts = sampleWorkspace().surveys.flatMap(({ versions }) => versions.slice(0, 1))
  const histories = Array.from({ length: 400 }, (_, index) => {
    const start = starts[index % starts.length]
    if (!start) throw new Error('Missing sample survey')
    return randomHistory(random, start.content)
  })
  const allSeries = ({ current, earlier }: SharedQuestion) =>
    current ? [current, ...earlier] : earlier

  it('shows an employee no number for a group of one to four', () => {
    let versionsLeftOut = 0
    for (const history of histories) {
      for (const question of resultsFor('employee', history)) {
        const groups: (number | null)[] = [question.notAsked]
        for (const { base, outcome, uncounted } of allSeries(question)) {
          versionsLeftOut += uncounted.length
          expect(base === null).toBe(outcome.type === 'tooFew')
          if (!base) continue
          expect(base.answered).toBeGreaterThanOrEqual(SMALLEST_GROUP)
          groups.push(base.blank, base.hidden)
          if (outcome.type === 'choice') groups.push(...outcome.options.map((o) => o.offered))
        }
        expect(groups.filter((size) => size !== null && size > 0 && size < 5)).toEqual([])
      }
    }
    expect(versionsLeftOut).toBeGreaterThan(30)
  })

  it('leaves no small group between a question and the one it depends on', () => {
    let pairs = 0
    for (const history of histories) {
      const results = resultsFor('employee', history)
      const counted = new Map(
        results.map((question) => [
          question.questionId,
          allSeries(question).flatMap(({ base, series, uncounted }) =>
            base
              ? series.definitions
                  .map(({ version }) => version)
                  .filter((version) => !uncounted.includes(version))
              : [],
          ),
        ]),
      )
      for (const [source, versions] of counted) {
        for (const [dependent, itsVersions] of counted) {
          const comparable = history.versions
            .filter(({ content: { questions } }) =>
              questions.some(({ id, showIf }) => id === dependent && showIf?.questionId === source),
            )
            .map(({ number }) => number)
          if (comparable.length === 0) continue
          pairs += 1
          const between = versions.filter(
            (version) => !comparable.includes(version) || !itsVersions.includes(version),
          )
          const people = history.responses.filter(
            ({ version, answers }) => between.includes(version) && source in answers,
          ).length
          expect(people === 0 || people >= SMALLEST_GROUP, `${source} and ${dependent}`).toBe(true)
        }
      }
    }
    expect(pairs).toBeGreaterThan(100)
  })

  it('always shows an employee parts that add up to the answered count', () => {
    let checked = 0
    for (const history of histories) {
      for (const { base, outcome } of resultsFor('employee', history).flatMap(allSeries)) {
        if (!base) continue
        const sum = (parts: readonly number[]) => parts.reduce((total, part) => total + part, 0)
        if (outcome.type === 'choice' && !outcome.multiple) {
          expect(sum(outcome.options.map(({ picked }) => picked ?? 0))).toBe(base.answered)
          checked += 1
        }
        if (outcome.type === 'yesno') expect(outcome.yes + outcome.no).toBe(base.answered)
        if (outcome.type === 'scale') {
          expect(sum(outcome.counts.map(({ count }) => count))).toBe(base.answered)
        }
      }
    }
    expect(checked).toBeGreaterThan(100)
  })

  it('shows an admin exactly what was stored', () => {
    for (const history of histories) {
      const strip = ({ uncounted, ...summary }: SharedSeries) => {
        expect(uncounted).toEqual([])
        return summary
      }
      const shown = resultsFor('admin', history).map(({ current, earlier, ...question }) => ({
        ...question,
        current: current && strip(current),
        earlier: earlier.map(strip),
      }))
      expect(shown).toEqual(summarise(history))
    }
  })
})
