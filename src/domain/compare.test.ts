import { describe, expect, it } from 'vitest'
import {
  areComparable,
  changesTo,
  compareContent,
  compareQuestions,
  levelOf,
  worstLevel,
} from './compare'
import { choice, content, scale, text, words, yesno } from './fixtures'
import type { Question } from './model'

const levels = (before: Question, after: Question) =>
  compareQuestions(before, after).map((change) => [change.kind, levelOf(change)])

describe('compareQuestions', () => {
  const colour = choice('colour', ['red', 'blue'])

  it('finds nothing in an unchanged question', () => {
    expect(compareQuestions(colour, structuredClone(colour))).toEqual([])
  })

  it.each<[string, Question, Question, string, string]>([
    ['new wording', colour, { ...colour, title: words('Which colour?') }, 'reworded', 'safe'],
    ['reordered options', colour, choice('colour', ['blue', 'red']), 'optionsReordered', 'safe'],
    ['required to optional', { ...colour, required: true }, colour, 'madeOptional', 'safe'],
    ['optional to required', colour, { ...colour, required: true }, 'madeRequired', 'note'],
    ['an added option', colour, choice('colour', ['red', 'blue', 'green']), 'optionAdded', 'note'],
    [
      'new scale labels',
      scale('s', 1, 5),
      scale('s', 1, 5, { lowLabel: words('Bad') }),
      'scaleLabelsChanged',
      'note',
    ],
    [
      'a new condition',
      colour,
      { ...colour, showIf: { kind: 'yesno', questionId: 'q', equals: true } },
      'audienceChanged',
      'note',
    ],
    ['a removed option', colour, choice('colour', ['red']), 'optionRemoved', 'breaking'],
    ['another type', colour, { ...colour, type: 'multiple' }, 'typeChanged', 'breaking'],
    ['another scale', scale('s', 1, 5), scale('s', 0, 10), 'scaleChanged', 'breaking'],
    ['a new meaning', colour, { ...colour, meaning: 2 }, 'meaningChanged', 'breaking'],
  ])('classifies %s', (_name, before, after, kind, level) => {
    expect(levels(before, after)).toEqual([[kind, level]])
  })

  it('does not call an added option a reorder', () => {
    const after = choice('colour', ['green', 'red', 'blue'])
    expect(levels(colour, after)).toEqual([['optionAdded', 'note']])
  })

  it('reads a swapped option as a removal plus an addition', () => {
    const kinds = compareQuestions(colour, choice('colour', ['red', 'green'])).map(
      ({ kind }) => kind,
    )
    expect(kinds).toEqual(['optionRemoved', 'optionAdded'])
  })

  it('ignores the order of options inside a condition', () => {
    const shown = (anyOf: string[]) =>
      yesno('q', { showIf: { kind: 'choice', questionId: 'colour', anyOf } })
    expect(compareQuestions(shown(['red', 'blue']), shown(['blue', 'red']))).toEqual([])
  })
})

describe('areComparable', () => {
  it('depends on direction: options may be added over time but not taken away', () => {
    const two = choice('colour', ['red', 'blue'])
    const three = choice('colour', ['red', 'blue', 'green'])
    expect(areComparable(two, three)).toBe(true)
    expect(areComparable(three, two)).toBe(false)
  })
})

describe('compareContent', () => {
  it('rates a new optional question safe and a new required one worth a note', () => {
    const before = content(text('a'))
    const optional = compareContent(before, content(text('a'), text('b')))
    const required = compareContent(before, content(text('a'), text('b', { required: true })))
    expect(worstLevel(optional)).toBe('safe')
    expect(worstLevel(required)).toBe('note')
  })

  it('does not report a move when a question is only inserted or removed', () => {
    const before = content(text('a'), text('b'), text('c'))
    const after = content(text('new'), text('a'), text('c'))
    expect(compareContent(before, after).map(({ kind }) => kind)).toEqual([
      'questionAdded',
      'questionRemoved',
    ])
  })

  it('reports a move once', () => {
    const before = content(text('a'), text('b'), text('c'))
    const after = content(text('c'), text('a'), text('b'))
    expect(compareContent(before, after)).toEqual([{ kind: 'questionsReordered' }])
  })

  describe('when a condition stays the same but its source changes', () => {
    const packing = scale('packing', 1, 5)
    const lowPacking = { kind: 'scale', questionId: 'packing', op: 'atMost', value: 3 } as const
    const damage = yesno('damage', { showIf: lowPacking })
    const refund = text('refund', {
      showIf: { kind: 'yesno', questionId: 'damage', equals: true },
    })
    const kindsFor = (id: string, source: Question) =>
      changesTo(
        id,
        content(packing, damage, refund, text('other')),
        content(source, damage, refund, text('other')),
      ).map(({ kind }) => kind)

    it('notes that "at most 3" selects other people on another scale', () => {
      expect(kindsFor('damage', scale('packing', 0, 10))).toEqual(['sourceChanged'])
    })

    it('follows a chain of conditions, and leaves unrelated questions alone', () => {
      expect(kindsFor('refund', scale('packing', 0, 10))).toEqual(['sourceChanged'])
      expect(kindsFor('other', scale('packing', 0, 10))).toEqual([])
    })

    it('also reacts when the source changes its own audience or meaning', () => {
      const shown = { kind: 'yesno', questionId: 'x', equals: true } as const
      expect(kindsFor('damage', { ...packing, showIf: shown })).toEqual(['sourceChanged'])
      expect(kindsFor('damage', { ...packing, meaning: 2 })).toEqual(['sourceChanged'])
    })

    it('says nothing when the source was only reworded', () => {
      expect(kindsFor('damage', { ...packing, title: words('Packing?') })).toEqual([])
    })
  })
})
