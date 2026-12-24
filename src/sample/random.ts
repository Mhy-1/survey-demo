/** Small seeded generator (mulberry32), so the sample is the same for every visitor. */
export function seededRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Picks an entry by weight. */
export function pick<const T>(
  random: () => number,
  weighted: readonly (readonly [T, number])[],
): T {
  const total = weighted.reduce((sum, [, weight]) => sum + weight, 0)
  let roll = random() * total
  for (const [value, weight] of weighted) {
    roll -= weight
    if (roll < 0) return value
  }
  const last = weighted.at(-1)
  if (!last) throw new Error('Nothing to pick from')
  return last[0]
}
