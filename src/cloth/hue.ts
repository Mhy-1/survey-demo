/** Three hues, then grey. A fourth result is told apart by its letter, not by a made-up colour. */
export const hueOf = (series: number) => Math.min(series, 3)

export const seriesLetter = (series: number) => String.fromCharCode(65 + series)
