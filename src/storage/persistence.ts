import type { Workspace } from '../domain/model'
import { savedWorkspace } from './schema'

export const WORKSPACE_KEY = 'same-thread:workspace:1'
export const DAMAGED_KEY = 'same-thread:damaged'

export type Stored =
  | { readonly status: 'empty' }
  | { readonly status: 'valid'; readonly workspace: Workspace }
  | { readonly status: 'damaged' }
  | { readonly status: 'unavailable' }

function parse(raw: string): unknown {
  try {
    return JSON.parse(raw)
  } catch {
    return undefined
  }
}

/** Unreadable data is moved aside rather than overwritten, so it can still be downloaded. */
export function readWorkspace(storage: Storage | null): Stored {
  if (!storage) return { status: 'unavailable' }
  try {
    const raw = storage.getItem(WORKSPACE_KEY)
    if (raw === null) return { status: 'empty' }

    const result = savedWorkspace.safeParse(parse(raw))
    if (result.success) return { status: 'valid', workspace: result.data }

    storage.setItem(DAMAGED_KEY, raw)
    storage.removeItem(WORKSPACE_KEY)
    return { status: 'damaged' }
  } catch {
    return { status: 'unavailable' }
  }
}

/** Whether storage still holds exactly this text. */
export function holds(storage: Storage | null, raw: string): boolean {
  try {
    return storage?.getItem(WORKSPACE_KEY) === raw
  } catch {
    return false
  }
}

export function write(storage: Storage | null, raw: string): boolean {
  if (!storage) return false
  try {
    storage.setItem(WORKSPACE_KEY, raw)
    return true
  } catch {
    return false
  }
}
