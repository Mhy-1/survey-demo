import {
  findSurvey,
  newSurvey,
  publish,
  replaceSurvey,
  saveDraft,
  submit,
  type Submission,
} from '../domain/commands'
import {
  workingContent,
  type Content,
  type Result,
  type Survey,
  type Workspace,
} from '../domain/model'
import { can, type Role } from '../domain/policy'
import { sampleWorkspace } from '../sample'
import { DAMAGED_KEY, holds, readWorkspace, WORKSPACE_KEY, write } from './persistence'

const ROLE_KEY = 'same-thread:role'

export type StoreState = {
  readonly workspace: Workspace
  readonly role: Role
  /** Set when saved data could not be read and the sample was loaded in its place. */
  readonly recovered: boolean
  /** The last destructive action, as long as it can still be taken back. */
  readonly undoable: 'reset' | 'discard' | null
  /** False when the browser refuses to store anything. The app still works until reload. */
  readonly persistent: boolean
}

type Environment = {
  /** Shared by all tabs. Null when the browser blocks storage altogether. */
  readonly local: Storage | null
  /** Per tab, so one tab can be the admin while another is an employee. */
  readonly session: Storage | null
  readonly now: () => string
  readonly newId: () => string
}

type Refusal = 'forbidden' | 'missing'

export function createStore({ local, session, now, newId }: Environment) {
  let state = initialState()
  let beforeLastAction: Workspace | null = null
  let lastWritten = ''
  const listeners = new Set<() => void>()

  function initialState(): StoreState {
    const stored = readWorkspace(local)
    return {
      workspace: stored.status === 'valid' ? stored.workspace : sampleWorkspace(),
      role: readRole(),
      recovered: hasDamagedCopy(),
      undoable: null,
      persistent: stored.status !== 'unavailable',
    }
  }

  function hasDamagedCopy(): boolean {
    try {
      return Boolean(local?.getItem(DAMAGED_KEY))
    } catch {
      return false
    }
  }

  function readRole(): Role {
    try {
      return session?.getItem(ROLE_KEY) === 'employee' ? 'employee' : 'admin'
    } catch {
      return 'admin'
    }
  }

  function set(next: Partial<StoreState>) {
    state = { ...state, ...next }
    for (const listener of listeners) listener()
  }

  /** Another tab may have written since we last looked, so commands start from what is stored. */
  function refresh() {
    if (!state.persistent) return
    const stored = readWorkspace(local)
    if (stored.status === 'valid') set({ workspace: stored.workspace })
    if (stored.status === 'empty') set({ workspace: sampleWorkspace() })
    if (stored.status === 'damaged') set({ workspace: sampleWorkspace(), recovered: true })
  }

  function save(workspace: Workspace, undoable: StoreState['undoable'] = null) {
    beforeLastAction = undoable && state.workspace
    lastWritten = JSON.stringify(workspace)
    set({ workspace, undoable, persistent: write(local, lastWritten) })
  }

  function withSurvey<Reason extends string>(
    id: string,
    command: (survey: Survey) => Result<Survey, Reason>,
  ): Result<Survey, Reason | Refusal> {
    refresh()
    const survey = findSurvey(state.workspace, id)
    if (!survey) return { ok: false, reason: 'missing' }
    const result = command(survey)
    if (result.ok) save(replaceSurvey(state.workspace, result.value))
    return result
  }

  return {
    getState: () => state,

    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },

    /**
     * Call with the key from the browser's storage event, which only fires for writes from
     * other tabs, or with null when events may have been missed.
     */
    onExternalWrite: (key: string | null) => {
      if (key !== null && key !== WORKSPACE_KEY) return
      set({ undoable: null })
      refresh()
    },

    setRole: (role: Role) => {
      try {
        session?.setItem(ROLE_KEY, role)
      } catch {
        // The role then lasts until reload.
      }
      set({ role })
    },

    editDraft: (id: string, edit: (content: Content) => Content) => {
      if (!can(state.role, 'survey.edit')) return
      withSurvey(id, (survey) => {
        const content = workingContent(survey)
        return { ok: true, value: content ? saveDraft(survey, edit(content)) : survey }
      })
    },

    /** Drops the draft. A survey that was never published has nothing left, so it goes too. */
    discardDraft: (id: string) => {
      if (!can(state.role, 'survey.edit')) return
      refresh()
      const surveys = state.workspace.surveys
        .filter((survey) => survey.id !== id || survey.versions.length > 0)
        .map((survey) => (survey.id === id ? { ...survey, draft: null } : survey))
      save({ surveys }, 'discard')
    },

    createSurvey: (): string | null => {
      if (!can(state.role, 'survey.edit')) return null
      refresh()
      const survey = newSurvey(newId())
      save({ surveys: [...state.workspace.surveys, survey] })
      return survey.id
    },

    publish: (id: string, basedOn: number) => {
      if (!can(state.role, 'survey.publish')) return { ok: false, reason: 'forbidden' } as const
      return withSurvey(id, (survey) => publish(survey, basedOn, now()))
    },

    submit: (
      id: string,
      submission: Pick<Submission, 'version' | 'publishedAt' | 'lang' | 'answers'>,
    ): Result<string, 'forbidden' | 'missing' | 'unknownVersion' | 'invalid'> => {
      if (!can(state.role, 'survey.answer')) return { ok: false, reason: 'forbidden' }
      const responseId = newId()
      const result = withSurvey(id, (survey) =>
        submit(survey, { ...submission, id: responseId, submittedAt: now() }),
      )
      return result.ok ? { ok: true, value: responseId } : result
    },

    resetSample: () => {
      refresh()
      save(sampleWorkspace(), 'reset')
    },

    /** Puts the whole workspace back, so it only runs if nobody has written since. */
    undo: () => {
      if (!state.undoable || !beforeLastAction) return
      if (!state.persistent || holds(local, lastWritten)) {
        save(beforeLastAction)
        return
      }
      set({ undoable: null })
      refresh()
    },

    keep: () => {
      set({ undoable: null })
    },

    readDamaged: () => local?.getItem(DAMAGED_KEY) ?? '',

    dismissRecovery: () => {
      try {
        local?.removeItem(DAMAGED_KEY)
      } catch {
        // Nothing to clean up if storage is gone.
      }
      set({ recovered: false })
    },
  }
}

export type Store = ReturnType<typeof createStore>
