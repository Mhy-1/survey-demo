import { describe, expect, it } from 'vitest'
import { layOut, nearestThread, threadCentre } from './geometry'

const end = ({ groups }: ReturnType<typeof layOut>) => {
  const last = groups.at(-1)
  return last ? last.start + last.width : 0
}

describe('layOut', () => {
  it.each([288, 358, 700, 1000])('fits 112 responses and a planned version into %i px', (width) => {
    const geometry = layOut([38, 44, 30, 0], true, width)
    expect(end(geometry)).toBeCloseTo(width)
    expect(geometry.pitch).toBeGreaterThan(1.5)
  })

  it('does not stretch a few responses over the whole width', () => {
    expect(layOut([4], false, 1000).pitch).toBe(14)
    expect(end(layOut([46], false, 1000))).toBe(46 * 14)
  })

  it('leaves room to label a version that has just one response', () => {
    const geometry = layOut([38, 44, 30, 1], false, 900)
    expect(geometry.groups[3]?.width).toBe(44)
    expect(end(geometry)).toBeCloseTo(900)
  })

  it('copes with versions nobody has answered', () => {
    expect(layOut([0, 0], false, 600).groups).toHaveLength(2)
  })
})

describe('nearestThread', () => {
  const geometry = layOut([10, 5], false, 1000)

  it('finds each thread at its own centre', () => {
    const found = Array.from({ length: 15 }, (_, index) =>
      nearestThread(geometry, threadCentre(geometry, index)),
    )
    expect(found).toEqual(Array.from({ length: 15 }, (_, index) => index))
  })

  it('snaps to an end or across a gap', () => {
    expect(nearestThread(geometry, -50)).toBe(0)
    expect(nearestThread(geometry, 5000)).toBe(14)
    expect(nearestThread(layOut([0], false, 500), 10)).toBeNull()
  })
})
