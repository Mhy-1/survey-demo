import { describe, expect, it } from 'vitest'
import { findSurvey, publish } from '../domain/commands'
import { sampleWorkspace } from '../sample'
import { weave } from './model'

const survey = findSurvey(sampleWorkspace(), 'how-we-work')
if (!survey?.draft) throw new Error('Missing sample survey')
const { draft } = survey

const row = (cloth: ReturnType<typeof weave>, id: string) => {
  const found = cloth.rows.find(({ question }) => question.id === id)
  return found?.cells.map(({ series, joint }) => [series, joint])
}

describe('weave', () => {
  it('gives every stored response one column and one stitch per question it was asked', () => {
    const cloth = weave(survey)
    expect(cloth.columns.map(({ responses }) => responses.length)).toEqual([38, 44, 30])
    for (const { cells } of cloth.rows) {
      cells.forEach(({ series, stitches }, index) => {
        expect(stitches).toHaveLength(
          series === null ? 0 : (cloth.columns[index]?.responses.length ?? 0),
        )
      })
    }
  })

  it('cuts a thread at a breaking change and marks a note without cutting', () => {
    const cloth = weave(survey)
    expect(row(cloth, 'fit')).toEqual([
      [0, 'start'],
      [0, 'same'],
      [1, 'cut'],
    ])
    expect(row(cloth, 'place')).toEqual([
      [0, 'start'],
      [0, 'note'],
      [0, 'same'],
    ])
    expect(row(cloth, 'parking')).toEqual([
      [0, 'start'],
      [0, 'same'],
      [null, 'gone'],
    ])
    expect(row(cloth, 'recommend')).toEqual([
      [null, 'same'],
      [null, 'same'],
      [0, 'start'],
    ])
  })

  it('shows a draft as a planned version, in the colours it will have once live', () => {
    const planned = weave(survey, draft.content)
    expect(planned.columns.at(-1)).toMatchObject({ version: 4, planned: true, responses: [] })
    expect(row(planned, 'fit')?.at(-1)).toEqual([0, 'rejoin'])

    const live = publish(survey, 3, '2026-12-20T00:00:00.000Z')
    if (!live.ok) throw new Error(live.reason)
    const colours = (cloth: ReturnType<typeof weave>) =>
      cloth.rows.map(({ cells }) => cells.map(({ series }) => series))
    expect(colours(weave(live.value))).toEqual(colours(planned))
  })

  it('knots a thread whose condition now rests on a changed question', () => {
    const delivery = findSurvey(sampleWorkspace(), 'delivery-feedback')
    const live = delivery?.versions[0]
    if (!delivery || !live) throw new Error('Missing sample survey')
    const edited = {
      ...live.content,
      questions: live.content.questions.map((question) =>
        question.id === 'packing' && question.type === 'scale'
          ? { ...question, min: 0, max: 10 }
          : question,
      ),
    }
    const planned = weave(delivery, edited)
    expect(row(planned, 'packing')?.at(-1)).toEqual([1, 'cut'])
    expect(row(planned, 'damage')?.at(-1)).toEqual([0, 'note'])
    expect(row(planned, 'comment')?.at(-1)).toEqual([0, 'same'])
  })

  it('gives one answer one shade everywhere in a colour, even after options were added', () => {
    const cloth = weave(survey, draft.content)
    const shades = new Map<string, Set<number>>()
    for (const { question, cells } of cloth.rows) {
      if (question.type === 'text') continue
      cells.forEach(({ series, stitches }, column) => {
        stitches.forEach(({ state, shade }, index) => {
          const answer = cloth.columns[column]?.responses[index]?.answers[question.id]
          if (state !== 'answered' || !answer) return
          const picked = answer.type === 'multiple' ? answer.options.length : answer
          const key = JSON.stringify([question.id, series, picked])
          shades.set(key, (shades.get(key) ?? new Set()).add(shade))
        })
      })
    }
    expect(shades.size).toBeGreaterThan(20)
    expect([...shades].filter(([, seen]) => seen.size > 1)).toEqual([])
  })
})
