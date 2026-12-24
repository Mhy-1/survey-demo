import { describe, expect, it } from 'vitest'
import { toCsv } from './csv'
import { content, scale, survey, text, words, yesno } from './fixtures'
import type { Answers, Survey } from './model'

const respond = (id: string, version: number, answers: Answers) =>
  ({ id, version, submittedAt: '2026-01-01T00:00:00.000Z', lang: 'en', answers }) as const

describe('toCsv', () => {
  it('gives each comparable series its own column and explains the gaps', () => {
    const base = survey(
      content(
        yesno('drives'),
        scale('q', 1, 5, { showIf: { kind: 'yesno', questionId: 'drives', equals: true } }),
      ),
      content(yesno('drives'), scale('q', 0, 10, { title: words('Rate it') })),
    )
    const full: Survey = {
      ...base,
      responses: [
        respond('r1', 1, {
          drives: { type: 'yesno', value: true },
          q: { type: 'scale', value: 4 },
        }),
        respond('r2', 1, { drives: { type: 'yesno', value: false } }),
        respond('r3', 2, {}),
      ],
    }
    expect(toCsv(full, 'en').split('\r\n')).toEqual([
      'response,version,submitted_at,language,"drives [v1, v2]",q [v1],Rate it [v2]',
      'r1,v1,2026-01-01T00:00:00.000Z,en,yes,4,(not asked)',
      'r2,v1,2026-01-01T00:00:00.000Z,en,no,(not shown),(not asked)',
      'r3,v2,2026-01-01T00:00:00.000Z,en,,(not asked),',
    ])
  })

  it('quotes separators and defuses text that a spreadsheet would run', () => {
    const base = survey(content(text('q')))
    const say = (value: string) => {
      const row = toCsv(
        { ...base, responses: [respond('r', 1, { q: { type: 'text', text: value } })] },
        'en',
      )
      return row.slice(row.indexOf(',en,') + 4)
    }
    expect(say('Hello, "you"')).toBe('"Hello, ""you"""')
    expect(say('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`)
    expect(say('-1')).toBe("'-1")
  })
})
