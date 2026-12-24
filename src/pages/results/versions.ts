import type { TFunction } from 'i18next'
import type { Lang } from '../../domain/model'
import { formatVersions } from '../../i18n/format'

/** "Versions 1–2, 4", or its Arabic counterpart. */
export function versionList(t: TFunction, versions: readonly number[], lang: Lang): string {
  return t('results.versions', { count: versions.length, list: formatVersions(versions, lang) })
}
