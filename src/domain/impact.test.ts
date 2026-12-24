import { describe, expect, it } from 'vitest'
import { sampleWorkspace } from '../sample'
import { seededRandom } from '../sample/random'
import { summarise } from './analytics'
import { publish, saveDraft } from './commands'
import { choice, content, randomEditor, scale, survey, text, words, yesno } from './fixtures'
import { publishImpact } from './impact'
import { workingContent, type Answers, type Content, type Question, type Survey } from './model'

function withAnswers(base: Survey, ...given: [version: number, answers: Answers][]): Survey {
  return {
    ...base,
    responses: given.map(([version, answers], index) => ({
      id: `r${index}`,
      version,
      submittedAt: '2026-01-01T00:00:00.000Z',
      lang: 'en',
      answers,
    })),
  }
}

const rated = (value: number): Answers => ({ q: { type: 'scale', value } })
const atMost = (questionId: string) =>
  ({ kind: 'scale', questionId, op: 'atMost', value: 3 }) as const
const picked = (option: string): Answers => ({ q: { type: 'single', option } })

describe('publishImpact', () => {
  it('keeps every answer when only the wording changed', () => {
    const live = withAnswers(survey(content(scale('q', 1, 5))), [1, rated(3)], [1, rated(4)])
    const impact = publishImpact(live, content(scale('q', 1, 5, { title: words('Clearer') })))
    expect(impact.nextVersion).toBe(2)
    expect(impact.questions).toEqual([{ questionId: 'q', kept: 2, setAside: 0, rejoined: 0 }])
  })

  it('sets answers aside on a new scale and brings back older ones that match again', () => {
    const live = withAnswers(
      survey(content(scale('q', 1, 5)), content(scale('q', 0, 10))),
      [1, rated(3)],
      [1, rated(5)],
      [2, rated(9)],
    )
    const impact = publishImpact(live, content(scale('q', 1, 5)))
    expect(impact.questions).toEqual([{ questionId: 'q', kept: 0, setAside: 1, rejoined: 2 }])
  })

  it('counts who chose an option that is being removed', () => {
    const live = withAnswers(
      survey(content(choice('q', ['a', 'b', 'c']))),
      [1, picked('a')],
      [1, picked('c')],
      [1, picked('c')],
    )
    const [removed] = publishImpact(live, content(choice('q', ['a', 'b']))).changes
    expect(removed).toMatchObject({ change: { kind: 'optionRemoved', optionId: 'c' }, affected: 2 })
  })

  it('replays stored answers to see who a new condition would include or leave out', () => {
    const note = (equals: boolean) =>
      text('note', { showIf: { kind: 'yesno', questionId: 'q', equals } })
    const yes: Answers = { q: { type: 'yesno', value: true } }
    const no: Answers = { q: { type: 'yesno', value: false } }
    const live = withAnswers(survey(content(yesno('q'), note(true))), [1, yes], [1, no], [1, {}])
    const [change] = publishImpact(live, content(yesno('q'), note(false))).changes
    expect(change).toMatchObject({ change: { kind: 'audienceChanged' }, affected: 2 })
  })

  it('counts every stored answer to a removed question, whichever version it came from', () => {
    const live = withAnswers(
      survey(content(scale('q', 1, 5), text('other')), content(scale('q', 0, 10), text('other'))),
      [1, rated(3)],
      [1, rated(5)],
      [2, rated(9)],
    )
    const [removed] = publishImpact(live, content(text('other'))).changes
    expect(removed).toMatchObject({ change: { kind: 'questionRemoved' }, affected: 3 })
  })

  it.each<[string, Question[], Question[]]>([
    ['is new', [], [yesno('source')]],
    ['has another scale', [scale('source', 1, 5)], [scale('source', 0, 10)]],
    [
      'depends on one that is not comparable',
      [scale('root', 1, 5), yesno('source', { showIf: atMost('root') })],
      [scale('root', 0, 10), yesno('source', { showIf: atMost('root') })],
    ],
  ])('gives no number when the question behind a new condition %s', (_name, before, after) => {
    const showIf = after.some(({ id, type }) => id === 'source' && type === 'scale')
      ? atMost('source')
      : ({ kind: 'yesno', questionId: 'source', equals: true } as const)
    const live = withAnswers(survey(content(...before, text('note'))), [1, {}], [1, {}])
    const { changes } = publishImpact(live, content(...after, text('note', { showIf })))
    expect(changes.find(({ change }) => change.kind === 'audienceChanged')?.affected).toBeNull()
  })

  it('gives no number when the question behind a new condition reaches more people', () => {
    // Whoever said no to "first" was never asked "second", and could still say yes to it.
    const ifYes = (questionId: string) =>
      ({ showIf: { kind: 'yesno', questionId, equals: true } }) as const
    const live = withAnswers(
      survey(content(yesno('first'), yesno('second', ifYes('first')), text('third'))),
      [1, { first: { type: 'yesno', value: false } }],
    )
    const draft = content(yesno('first'), yesno('second'), text('third', ifYes('second')))
    const affected = publishImpact(live, draft).changes.flatMap((impact) =>
      impact.change.kind === 'audienceChanged'
        ? [[impact.change.questionId, impact.affected]]
        : [],
    )
    expect(affected).toEqual([
      ['second', 1],
      ['third', null],
    ])
  })

  it('gives no number when a new condition names an option nobody was offered', () => {
    const live = withAnswers(
      survey(content(choice('q', ['a', 'b']), text('note'))),
      [1, picked('a')],
      [1, picked('b')],
    )
    const affectedBy = (anyOf: string[]) => {
      const note = text('note', { showIf: { kind: 'choice', questionId: 'q', anyOf } })
      const { changes } = publishImpact(live, content(choice('q', ['a', 'b', 'c']), note))
      return changes.find(({ change }) => change.kind === 'audienceChanged')?.affected
    }
    expect(affectedBy(['a'])).toBe(1)
    expect(affectedBy(['c'])).toBeNull()
    expect(affectedBy(['a', 'c'])).toBeNull()
  })

  it('copes with a draft whose conditions point at each other', () => {
    const on = (questionId: string) =>
      ({ showIf: { kind: 'yesno', questionId, equals: true } }) as const
    const live = withAnswers(survey(content(yesno('a'), yesno('b', on('a')))), [1, {}])
    const { changes } = publishImpact(live, content(yesno('b', on('a')), yesno('a', on('b'))))
    expect(changes.map(({ change }) => change.kind)).toContain('audienceChanged')
  })

  it('has nothing to weigh up before the first version', () => {
    const fresh: Survey = { ...survey(), draft: { basedOn: 0, content: content(text('q')) } }
    expect(publishImpact(fresh, content(text('q')))).toEqual({
      nextVersion: 1,
      changes: [],
      questions: [],
    })
  })
})

describe('the promise made before publishing', () => {
  /** False when the edits cancelled out or left something unfinished, so nothing was published. */
  function predictionHolds(before: Survey, edited: Content): boolean {
    const predicted = publishImpact(before, edited)
    const draft = saveDraft(before, edited)
    const result = publish(draft, before.versions.length, '2027-01-01T00:00:00.000Z')
    if (!result.ok) return false

    const earlier = summarise(before)
    const after = summarise(result.value)
    for (const { questionId, kept, setAside, rejoined } of predicted.questions) {
      const now = after.find((summary) => summary.questionId === questionId)
      expect(now?.current?.base.answered ?? 0).toBe(kept + rejoined)
      const then = earlier.find((summary) => summary.questionId === questionId)
      expect(then?.current?.base.answered).toBe(kept + setAside)
    }
    for (const { change, affected } of predicted.changes) {
      if (change.kind !== 'questionRemoved') continue
      const removed = after.find((summary) => summary.questionId === change.questionId)
      const stillReadable = removed?.earlier.reduce((sum, { base }) => sum + base.answered, 0)
      expect(affected).toBe(stillReadable)
    }
    return true
  }

  it('matches the results after the sample draft goes live', () => {
    const [flagship] = sampleWorkspace().surveys
    if (!flagship?.draft) throw new Error('The sample should start with a draft')
    expect(predictionHolds(flagship, flagship.draft.content)).toBe(true)
    const fit = publishImpact(flagship, flagship.draft.content).questions.find(
      ({ questionId }) => questionId === 'fit',
    )
    expect(fit).toEqual({ questionId: 'fit', kept: 0, setAside: 30, rejoined: 82 })
  })

  it('matches the results after 500 random sets of edits', () => {
    const random = seededRandom(99)
    const edit = randomEditor(random)
    const surveys = sampleWorkspace().surveys
    let published = 0
    for (let round = 0; round < 500; round += 1) {
      const target = surveys[round % surveys.length]
      const start = target && workingContent({ ...target, draft: null })
      if (!target || !start) throw new Error('Missing sample survey')
      const edits = 1 + Math.floor(random() * 4)
      const edited = Array.from({ length: edits }).reduce<Content>(edit, start)
      if (predictionHolds(target, edited)) published += 1
    }
    expect(published).toBeGreaterThan(200)
  })
})
