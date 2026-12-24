export type Group = {
  readonly start: number
  readonly width: number
  /** Index of the group's first thread across the whole cloth. */
  readonly first: number
  readonly count: number
}

export type Geometry = {
  readonly width: number
  /** Distance between two neighbouring threads. */
  readonly pitch: number
  readonly gap: number
  readonly groups: readonly Group[]
}

const WIDEST_PITCH = 14

/** Fits every thread into the width, keeping room for a label over versions with few responses. */
export function layOut(counts: readonly number[], planned: boolean, width: number): Geometry {
  const narrow = width < 560
  const gap = narrow ? 12 : 28
  const smallest = narrow ? 26 : 44
  const plannedWidth = narrow ? 44 : 112
  const isPlanned = (index: number) => planned && index === counts.length - 1

  const room = width - gap * (counts.length - 1) - (planned ? plannedWidth : 0)
  const fixed = new Set(counts.flatMap((_, index) => (isPlanned(index) ? [index] : [])))
  let pitch = WIDEST_PITCH
  for (;;) {
    const flexible = counts.flatMap((count, index) => (fixed.has(index) ? [] : [{ count, index }]))
    const threads = flexible.reduce((sum, { count }) => sum + count, 0)
    const reserved = (fixed.size - (planned ? 1 : 0)) * smallest
    pitch = Math.min(WIDEST_PITCH, threads ? (room - reserved) / threads : WIDEST_PITCH)
    const tooSmall = flexible.filter(({ count }) => count * pitch < smallest)
    if (tooSmall.length === 0) break
    for (const { index } of tooSmall) fixed.add(index)
  }

  let start = 0
  let first = 0
  const groups = counts.map((count, index): Group => {
    const size = isPlanned(index) ? plannedWidth : Math.max(count * pitch, smallest)
    const group = { start, width: size, first, count }
    start += size + gap
    first += count
    return group
  })
  return { width, pitch, gap, groups }
}

export function threadCentre({ groups, pitch }: Geometry, index: number): number {
  const group = groups.find(({ first, count }) => index >= first && index < first + count)
  return group ? group.start + (index - group.first + 0.5) * pitch : 0
}

export function nearestThread(geometry: Geometry, x: number): number | null {
  const { groups, pitch } = geometry
  const candidates = groups
    .filter(({ count }) => count > 0)
    .map(({ start, first, count }) => {
      const offset = Math.min(count - 1, Math.max(0, Math.floor((x - start) / pitch)))
      return first + offset
    })
  const distance = (index: number) => Math.abs(threadCentre(geometry, index) - x)
  return candidates.toSorted((a, b) => distance(a) - distance(b))[0] ?? null
}
