import { describe, expect, it } from 'vitest'
import { summarise } from './analytics'
import { choice, content, scale, survey, text, yesno } from './fixtures'
import type { Answers, Survey } from './model'

function answered(base: Survey, ...given: [version: number, answers: Answers][]): Survey {
  const responses = given.map(([version, answers], index) => ({
    id: `r${index}`,
    version,
    submittedAt: '2026-01-01T00:00:00.000Z',
    lang: 'en' as const,
    answers,
  }))
  return { ...base, responses }
}
const pickOne = (option: string): Answers => ({ q: { type: 'single', option } })

describe('summarise', () => {
  it('measures an added option only against people who could choose it', () => {
    const [summary] = summarise(
      answered(
        survey(content(choice('q', ['a', 'b'])), content(choice('q', ['a', 'b', 'c']))),
        [1, pickOne('a')],
        [1, pickOne('b')],
        [2, pickOne('c')],
        [2, pickOne('a')],
      ),
    )
    const outcome = summary?.current?.outcome
    if (outcome?.type !== 'choice') throw new Error('Expected a choice')
    expect(
      outcome.options.map(({ option, picked, offered }) => [option.id, picked, offered]),
    ).toEqual([
      ['a', 2, 4],
      ['b', 1, 4],
      ['c', 1, 2],
    ])
    expect(summary?.current?.notes).toEqual([
      { version: 2, change: { kind: 'optionAdded', optionId: 'c' } },
    ])
  })

  it('never mixes two scales', () => {
    const [summary] = summarise(
      answered(
        survey(content(scale('q', 1, 5)), content(scale('q', 0, 10))),
        [1, { q: { type: 'scale', value: 5 } }],
        [2, { q: { type: 'scale', value: 6 } }],
        [2, { q: { type: 'scale', value: 9 } }],
      ),
    )
    expect(summary?.current?.outcome).toMatchObject({ type: 'scale', average: 7.5 })
    expect(summary?.earlier).toHaveLength(1)
    expect(summary?.earlier[0]?.outcome).toMatchObject({ type: 'scale', average: 5 })
    expect(summary?.current?.apartBecause).toEqual([])
    expect(summary?.earlier[0]?.apartBecause).toEqual([
      { kind: 'scaleChanged', from: [1, 5], to: [0, 10] },
    ])
  })

  it('does not count a hidden question as unanswered', () => {
    const questions = content(
      yesno('drives'),
      text('q', { showIf: { kind: 'yesno', questionId: 'drives', equals: true } }),
    )
    const summary = summarise(
      answered(
        survey(questions),
        [1, { drives: { type: 'yesno', value: true }, q: { type: 'text', text: 'Hi' } }],
        [1, { drives: { type: 'yesno', value: true } }],
        [1, { drives: { type: 'yesno', value: false } }],
      ),
    ).find(({ questionId }) => questionId === 'q')
    expect(summary?.current?.base).toEqual({ answered: 1, blank: 1, hidden: 1 })
  })

  it('reports earlier respondents as not asked, and keeps a removed question', () => {
    const summaries = summarise(
      answered(
        survey(content(text('old')), content(text('new'))),
        [1, { old: { type: 'text', text: 'Kept' } }],
        [2, {}],
      ),
    )
    const [added, removed] = summaries
    expect(added).toMatchObject({ questionId: 'new', notAsked: 1, earlier: [] })
    expect(removed).toMatchObject({ questionId: 'old', current: null, notAsked: 1 })
    expect(removed?.earlier[0]?.base.answered).toBe(1)
  })

  it('keeps answers together but says so when the question behind a condition changed', () => {
    const damage = text('damage', {
      showIf: { kind: 'scale', questionId: 'packing', op: 'atMost', value: 3 },
    })
    const damageSummary = summarise(
      survey(content(scale('packing', 1, 5), damage), content(scale('packing', 0, 10), damage)),
    ).find(({ questionId }) => questionId === 'damage')
    expect(damageSummary?.earlier).toEqual([])
    expect(damageSummary?.current?.notes).toEqual([
      { version: 2, change: { kind: 'sourceChanged' } },
    ])
  })

  it('leads a removed question with the result that was live last, even if it had rejoined', () => {
    const summary = summarise(
      survey(
        content(scale('q', 1, 5)),
        content(scale('q', 0, 10)),
        content(scale('q', 1, 5)),
        content(text('other')),
      ),
    ).find(({ questionId }) => questionId === 'q')
    const versions = summary?.earlier.map(({ series }) =>
      series.definitions.map(({ version }) => version),
    )
    expect(versions).toEqual([[1, 3], [2]])
    expect(summary?.earlier.map(({ apartBecause }) => apartBecause.length)).toEqual([0, 1])
  })

  it('has no average before the first answer', () => {
    const [summary] = summarise(survey(content(scale('q', 1, 5))))
    expect(summary?.current?.outcome).toMatchObject({ average: null })
  })
})
