import { describe, expect, it } from 'vitest'
import { compareContent, levelOf } from '../domain/compare'
import { savedWorkspace } from '../storage/schema'
import { sampleWorkspace } from '.'

const { surveys } = sampleWorkspace()

describe('sample data', () => {
  it('is the same every time and passes the checks saved data has to pass', () => {
    expect(sampleWorkspace()).toEqual(sampleWorkspace())
    expect(savedWorkspace.safeParse(sampleWorkspace()).success).toBe(true)
  })

  it('is written in both languages', () => {
    const missing: string[] = []
    JSON.stringify(surveys, (key, value: unknown) => {
      if (
        value &&
        typeof value === 'object' &&
        'en' in value &&
        'ar' in value &&
        (!value.en || !value.ar)
      ) {
        missing.push(key)
      }
      return value
    })
    expect(missing).toEqual([])
  })

  it('never repeats a comment', () => {
    const texts = surveys.flatMap(({ responses }) =>
      responses.flatMap(({ answers }) =>
        Object.values(answers).flatMap((answer) => (answer.type === 'text' ? [answer.text] : [])),
      ),
    )
    expect(new Set(texts).size).toBe(texts.length)
  })

  it('starts with a draft that shows every level of change', () => {
    const [flagship] = surveys
    const live = flagship?.versions.at(-1)
    if (!live || !flagship?.draft) throw new Error('Missing draft')
    const levels = compareContent(live.content, flagship.draft.content).map(levelOf)
    expect(new Set(levels)).toEqual(new Set(['safe', 'note', 'breaking']))
  })
})
