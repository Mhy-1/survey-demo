import type { Lang } from '../domain/model'

// Plain "ar-SA" can fall back to the Hijri calendar and other digits, so both are explicit.
const LOCALES: Record<Lang, string> = { en: 'en-GB', ar: 'ar-SA-u-ca-gregory-nu-latn' }

export function formatDate(iso: string, lang: Lang, style: 'short' | 'long' = 'short'): string {
  return new Intl.DateTimeFormat(LOCALES[lang], {
    day: 'numeric',
    month: style === 'long' ? 'long' : 'short',
    ...(style === 'long' ? { year: 'numeric' } : {}),
  }).format(new Date(iso))
}

export function formatPercent(part: number, whole: number, lang: Lang): string {
  return new Intl.NumberFormat(LOCALES[lang], { style: 'percent' }).format(whole ? part / whole : 0)
}

export function formatAverage(value: number, lang: Lang): string {
  return new Intl.NumberFormat(LOCALES[lang], {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)
}

/** Unicode isolates keep left-to-right runs in order inside Arabic sentences. */
const isolate = (text: string) => `\u2066${text}\u2069`

export function formatRange([min, max]: readonly [number, number]): string {
  return isolate(`${min}–${max}`)
}

/** 1, 2, 3, 5 becomes "1–3, 5". */
export function formatVersions(versions: readonly number[], lang: Lang): string {
  const runs: [number, number][] = []
  for (const version of versions) {
    const run = runs.at(-1)
    if (run?.[1] === version - 1) run[1] = version
    else runs.push([version, version])
  }
  return runs
    .map(([from, to]) => (from === to ? String(from) : formatRange([from, to])))
    .join(lang === 'ar' ? '، ' : ', ')
}
