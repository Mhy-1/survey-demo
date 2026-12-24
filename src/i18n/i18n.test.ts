import { describe, expect, it } from 'vitest'
import { ar } from './ar'
import { en } from './en'
import { formatDate, formatVersions } from './format'

type Tree = { readonly [key: string]: string | Tree }

function flatten(tree: Tree, path = ''): Map<string, string> {
  return new Map(
    Object.entries(tree).flatMap(([key, value]) =>
      typeof value === 'string'
        ? [[path + key, value] as const]
        : [...flatten(value, `${path}${key}.`)],
    ),
  )
}

const PLURAL = /_(zero|one|two|few|many|other)$/
const english = flatten(en)
const arabic = flatten(ar)
const baseKeys = (messages: Map<string, string>) =>
  new Set([...messages.keys()].map((key) => key.replace(PLURAL, '')))
const variables = (message: string) => new Set(message.match(/{{\w+}}/g))

describe('messages', () => {
  it('cover the same keys in both languages', () => {
    expect([...baseKeys(arabic)].sort()).toEqual([...baseKeys(english)].sort())
  })

  it('have all six plural forms in Arabic', () => {
    const plurals = [...english.keys()]
      .filter((key) => key.endsWith('_other'))
      .map((key) => key.replace(PLURAL, ''))
    const missing = plurals.flatMap((key) =>
      ['zero', 'one', 'two', 'few', 'many', 'other']
        .map((form) => `${key}_${form}`)
        .filter((form) => !arabic.has(form)),
    )
    expect(missing).toEqual([])
  })

  it('use the same variables, apart from counts that Arabic writes as words', () => {
    for (const [key, message] of arabic) {
      const original = english.get(key) ?? english.get(key.replace(PLURAL, '_other')) ?? ''
      const expected = variables(original)
      const used = variables(message)
      if (PLURAL.test(key)) {
        expected.delete('{{count}}')
        used.delete('{{count}}')
      }
      expect([key, ...used].sort()).toEqual([key, ...expected].sort())
    }
  })
})

describe('formatting', () => {
  it('groups consecutive versions', () => {
    expect(formatVersions([1, 2, 3, 5], 'en')).toBe('\u20661–3\u2069, 5')
    expect(formatVersions([1, 4], 'ar')).toBe('1، 4')
  })

  it('uses the Gregorian calendar and Latin digits in Arabic', () => {
    expect(formatDate('2026-11-09T12:00:00.000Z', 'ar', 'long')).toMatch(/9 نوفمبر 2026/)
  })
})
