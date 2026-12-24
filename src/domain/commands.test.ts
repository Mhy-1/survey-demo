import { describe, expect, it } from 'vitest'
import { answerProblems } from './answers'
import { contentProblems } from './authoring'
import { newSurvey, publish, saveDraft, submit } from './commands'
import { addQuestion, moveQuestion, removeQuestion, restoreQuestion } from './edit'
import { choice, content, publishedAt, scale, survey, text, words, yesno } from './fixtures'
import type { Answers, Question } from './model'

const AT = '2026-05-01T00:00:00.000Z'
const submission = (version: number, answers: Answers) =>
  ({
    id: 'r1',
    version,
    publishedAt: publishedAt(version),
    submittedAt: AT,
    lang: 'en',
    answers,
  }) as const

describe('publish', () => {
  const live = survey(content(text('a')))
  const edited = saveDraft(live, content(text('a'), text('b')))

  it('adds a version, clears the draft and leaves history untouched', () => {
    const result = publish(edited, 1, AT)
    if (!result.ok) throw new Error(result.reason)
    expect(result.value.versions).toHaveLength(2)
    expect(result.value.versions[0]).toBe(live.versions[0])
    expect(result.value.draft).toBeNull()
  })

  it('refuses when someone else published since the review was opened', () => {
    const first = publish(edited, 1, AT)
    if (!first.ok) throw new Error(first.reason)
    const again = saveDraft(first.value, content(text('a')))
    expect(publish(again, 1, AT)).toEqual({ ok: false, reason: 'outdated' })
  })

  it('refuses without a draft, and refuses an incomplete one', () => {
    expect(publish(live, 1, AT)).toEqual({ ok: false, reason: 'noDraft' })
    expect(publish(newSurvey('s'), 0, AT)).toEqual({ ok: false, reason: 'incomplete' })
  })
})

describe('saveDraft', () => {
  it('drops the draft once it matches the live version again', () => {
    const live = survey(content(text('a')))
    const edited = saveDraft(live, content(text('a', { title: words('New') })))
    expect(edited.draft?.basedOn).toBe(1)
    expect(saveDraft(edited, content(text('a'))).draft).toBeNull()
  })
})

describe('submit', () => {
  const two = survey(content(scale('q', 1, 5)), content(scale('q', 0, 10)))

  it('stores a late response with the version the respondent was reading', () => {
    const result = submit(two, submission(1, { q: { type: 'scale', value: 5 } }))
    if (!result.ok) throw new Error(result.reason)
    expect(result.value.responses[0]).toMatchObject({ version: 1 })
  })

  it('checks answers against that version, not the newest one', () => {
    const outOfRange = { q: { type: 'scale', value: 9 } } as const
    expect(submit(two, submission(1, outOfRange))).toEqual({ ok: false, reason: 'invalid' })
    expect(submit(two, submission(2, outOfRange)).ok).toBe(true)
  })

  it('refuses another version that was published under the same number', () => {
    const opened = { ...submission(2, {}), publishedAt: '2025-12-31T00:00:00.000Z' }
    expect(submit(two, opened)).toEqual({ ok: false, reason: 'unknownVersion' })
  })

  it('refuses a version that never existed', () => {
    expect(submit(two, submission(3, {}))).toEqual({ ok: false, reason: 'unknownVersion' })
  })

  it('does not demand an answer to a required question that was hidden', () => {
    const questions = content(
      yesno('drives', { required: true }),
      text('car', {
        required: true,
        showIf: { kind: 'yesno', questionId: 'drives', equals: true },
      }),
    )
    const answers = (value: boolean): Answers => ({ drives: { type: 'yesno', value } })
    expect(submit(survey(questions), submission(1, answers(false))).ok).toBe(true)
    expect(submit(survey(questions), submission(1, answers(true))).ok).toBe(false)
  })
})

describe('answerProblems', () => {
  const questions = [
    choice('one', ['a', 'b']),
    choice('many', ['a', 'b'], { type: 'multiple' }),
    scale('score', 1, 5),
  ]
  it.each<[string, Answers]>([
    ['an unknown option', { one: { type: 'single', option: 'z' } }],
    ['a repeated option', { many: { type: 'multiple', options: ['a', 'a'] } }],
    ['a value between steps', { score: { type: 'scale', value: 2.5 } }],
    ['a value off the scale', { score: { type: 'scale', value: 6 } }],
    ['the wrong kind of answer', { score: { type: 'yesno', value: true } }],
    ['an unknown question', { nope: { type: 'text', text: 'x' } }],
  ])('rejects %s', (_name, answers) => {
    expect(answerProblems(questions, answers)).toHaveLength(1)
  })
})

describe('contentProblems', () => {
  const problems = (...questions: Question[]) =>
    contentProblems(content(...questions)).map(({ reason }) => reason)
  const onColour = (anyOf: string[]) =>
    text('why', { showIf: { kind: 'choice', questionId: 'colour', anyOf } })

  it('accepts a complete draft', () => {
    expect(problems(choice('colour', ['red', 'blue']), onColour(['red']))).toEqual([])
  })

  it.each<[string, Question[], string]>([
    ['no questions', [], 'noQuestions'],
    ['an empty question', [text('a', { title: words(' ') })], 'emptyQuestion'],
    ['a single option', [choice('a', ['x'])], 'tooFewOptions'],
    ['the same option twice', [choice('a', ['x', 'X'])], 'duplicateOption'],
    ['a condition on a deleted question', [onColour(['red'])], 'conditionMissing'],
    [
      'a condition on a later question',
      [onColour(['red']), choice('colour', ['red', 'blue'])],
      'conditionAfter',
    ],
    [
      'a condition on a deleted option',
      [choice('colour', ['blue', 'green']), onColour(['red'])],
      'conditionMismatch',
    ],
    [
      'a condition on a question that changed type',
      [yesno('colour'), onColour(['red'])],
      'conditionMismatch',
    ],
  ])('blocks %s', (_name, questions, reason) => {
    expect(problems(...questions)).toEqual([reason])
  })
})

describe('editing', () => {
  const live = content(text('a'), text('b'), text('c'))
  const order = (value: typeof live) => value.questions.map(({ id }) => id).join('')

  it('ignores a move past either end', () => {
    expect(order(moveQuestion(live, 'a', -1))).toBe('abc')
    expect(order(moveQuestion(live, 'c', 1))).toBe('abc')
    expect(order(moveQuestion(live, 'c', -1))).toBe('acb')
  })

  it('puts a removed question back after its old neighbour', () => {
    expect(order(restoreQuestion(removeQuestion(live, 'b'), live, 'b'))).toBe('abc')
    expect(order(restoreQuestion(removeQuestion(live, 'a'), live, 'a'))).toBe('abc')
  })

  it('treats restoring a new question as removing it', () => {
    expect(order(restoreQuestion(addQuestion(live, 'd'), live, 'd'))).toBe('abc')
  })
})
