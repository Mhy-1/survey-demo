import { describe, expect, it } from 'vitest'
import { choice, content, scale, survey, text, words } from './fixtures'
import type { Question } from './model'
import { buildSeries, questionIds, seriesOfVersion } from './series'

function versionsPerSeries(...history: (Question | null)[]) {
  const { versions } = survey(
    ...history.map((question) => content(...(question ? [question] : []))),
  )
  return buildSeries('q', versions).map(({ definitions }) =>
    definitions.map(({ version }) => version),
  )
}

describe('buildSeries', () => {
  it('keeps comparable versions together', () => {
    expect(
      versionsPerSeries(
        choice('q', ['a', 'b']),
        choice('q', ['a', 'b', 'c']),
        choice('q', ['a', 'b', 'c'], { title: words('Reworded') }),
      ),
    ).toEqual([[1, 2, 3]])
  })

  it('lets a version rejoin an earlier series when the scale comes back', () => {
    expect(versionsPerSeries(scale('q', 1, 5), scale('q', 0, 10), scale('q', 1, 5))).toEqual([
      [1, 3],
      [2],
    ])
  })

  it('compares with every member, not only the latest one', () => {
    // v3 only drops what v2 added. It matches v1, but v1 and v2 already share a series.
    expect(
      versionsPerSeries(
        choice('q', ['a', 'b']),
        choice('q', ['a', 'b', 'c']),
        choice('q', ['a', 'b']),
      ),
    ).toEqual([[1, 2], [3]])
  })

  it('splits when the author says the meaning changed', () => {
    expect(versionsPerSeries(text('q'), text('q', { meaning: 2, title: words('Other') }))).toEqual([
      [1],
      [2],
    ])
  })

  it('carries on after a version that did not ask the question', () => {
    expect(versionsPerSeries(text('q'), null, text('q'))).toEqual([[1, 3]])
  })

  it('finds the series that holds a version', () => {
    const { versions } = survey(content(scale('q', 1, 5)), content(scale('q', 0, 10)))
    expect(seriesOfVersion(buildSeries('q', versions), 2)?.index).toBe(1)
    expect(seriesOfVersion(buildSeries('q', versions), 9)).toBeUndefined()
  })
})

describe('questionIds', () => {
  it('lists the live questions in order, then the retired ones', () => {
    const { versions } = survey(
      content(text('old'), text('a'), text('b')),
      content(text('b'), text('a'), text('c')),
    )
    expect(questionIds(versions)).toEqual(['b', 'a', 'c', 'old'])
  })
})
