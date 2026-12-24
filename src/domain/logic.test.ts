import { describe, expect, it } from 'vitest'
import { choice, scale, text, yesno } from './fixtures'
import { answersToKeep, answerStates, visibleQuestionIds } from './logic'
import type { Answers, Question } from './model'

const visible = (questions: Question[], answers: Answers) => [
  ...visibleQuestionIds(questions, answers),
]

const chain = [
  yesno('drives'),
  choice('parks', ['garage', 'street'], {
    showIf: { kind: 'yesno', questionId: 'drives', equals: true },
  }),
  text('garage-note', { showIf: { kind: 'choice', questionId: 'parks', anyOf: ['garage'] } }),
]

describe('visibleQuestionIds', () => {
  it('hides a conditional question until its condition is met', () => {
    expect(visible(chain, {})).toEqual(['drives'])
    expect(visible(chain, { drives: { type: 'yesno', value: true } })).toEqual(['drives', 'parks'])
  })

  it('hides everything that depended on a question that became hidden', () => {
    const answers: Answers = {
      drives: { type: 'yesno', value: false },
      parks: { type: 'single', option: 'garage' },
    }
    expect(visible(chain, answers)).toEqual(['drives'])
  })

  it('compares scales on both sides of the boundary', () => {
    const questions = [
      scale('score', 1, 5),
      text('why-low', { showIf: { kind: 'scale', questionId: 'score', op: 'atMost', value: 2 } }),
      text('why-high', { showIf: { kind: 'scale', questionId: 'score', op: 'atLeast', value: 4 } }),
    ]
    const at = (value: number) => visible(questions, { score: { type: 'scale', value } })
    expect(at(2)).toEqual(['score', 'why-low'])
    expect(at(3)).toEqual(['score'])
    expect(at(4)).toEqual(['score', 'why-high'])
  })

  it('matches a multiple choice when any picked option is listed', () => {
    const questions = [
      choice('tools', ['a', 'b', 'c'], { type: 'multiple' }),
      text('about-b', { showIf: { kind: 'choice', questionId: 'tools', anyOf: ['b'] } }),
    ]
    expect(visible(questions, { tools: { type: 'multiple', options: ['a', 'b'] } })).toContain(
      'about-b',
    )
    expect(visible(questions, { tools: { type: 'multiple', options: ['a', 'c'] } })).not.toContain(
      'about-b',
    )
  })

  it('treats a condition on a later or missing question as not met', () => {
    const questions = [
      text('first', { showIf: { kind: 'yesno', questionId: 'second', equals: true } }),
      yesno('second'),
      text('orphan', { showIf: { kind: 'yesno', questionId: 'gone', equals: true } }),
    ]
    expect(visible(questions, { second: { type: 'yesno', value: true } })).toEqual(['second'])
  })
})

describe('answersToKeep', () => {
  it('drops answers typed before a later choice hid the question', () => {
    const answers: Answers = {
      drives: { type: 'yesno', value: false },
      parks: { type: 'single', option: 'garage' },
      'garage-note': { type: 'text', text: 'Level two' },
    }
    expect(answersToKeep(chain, answers)).toEqual({ drives: { type: 'yesno', value: false } })
  })

  it('drops blanks, including text that is only spaces', () => {
    const questions = [text('note'), choice('tools', ['a'], { type: 'multiple' })]
    const answers: Answers = {
      note: { type: 'text', text: '   ' },
      tools: { type: 'multiple', options: [] },
    }
    expect(answersToKeep(questions, answers)).toEqual({})
  })
})

describe('answerStates', () => {
  it('tells apart answered, left blank, hidden and not part of the version', () => {
    const stateOf = answerStates([...chain, text('comment')], {
      drives: { type: 'yesno', value: false },
    })
    expect(stateOf('drives')).toBe('answered')
    expect(stateOf('comment')).toBe('blank')
    expect(stateOf('parks')).toBe('hidden')
    expect(stateOf('added-later')).toBe('absent')
  })
})
