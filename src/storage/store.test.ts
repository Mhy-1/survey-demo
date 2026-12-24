import { beforeEach, describe, expect, it } from 'vitest'
import { findSurvey } from '../domain/commands'
import { removeQuestion, writeText } from '../domain/edit'
import { sampleWorkspace } from '../sample'
import { DAMAGED_KEY, WORKSPACE_KEY } from './persistence'
import { createStore, type Store } from './store'

class MemoryStorage implements Storage {
  #items = new Map<string, string>()
  full = false
  get length() {
    return this.#items.size
  }
  key = (index: number) => [...this.#items.keys()][index] ?? null
  getItem = (key: string) => this.#items.get(key) ?? null
  removeItem = (key: string) => void this.#items.delete(key)
  clear = () => {
    this.#items.clear()
  }
  setItem = (key: string, value: string) => {
    if (this.full) throw new DOMException('Full', 'QuotaExceededError')
    this.#items.set(key, value)
  }
}

let local: MemoryStorage
let ids = 0
const openTab = () =>
  createStore({
    local,
    session: new MemoryStorage(),
    now: () => '2026-12-20T09:00:00.000Z',
    newId: () => `id-${ids++}`,
  })

const flagship = (store: Store) => {
  const survey = findSurvey(store.getState().workspace, 'how-we-work')
  if (!survey) throw new Error('Missing sample survey')
  return survey
}
const rename = (store: Store, name: string) => {
  store.editDraft('how-we-work', (content) => ({
    ...content,
    title: writeText(content.title, 'en', name),
  }))
}

beforeEach(() => {
  local = new MemoryStorage()
})

describe('saving', () => {
  it('starts from the sample and survives a reload', () => {
    const store = openTab()
    expect(store.getState().workspace).toEqual(sampleWorkspace())
    rename(store, 'Renamed')
    expect(flagship(openTab()).draft?.content.title.en).toBe('Renamed')
  })

  it('goes back to the sample on request', () => {
    const store = openTab()
    store.discardDraft('how-we-work')
    store.resetSample()
    expect(openTab().getState().workspace).toEqual(sampleWorkspace())
  })

  it('can take back a discarded draft and a reset, until something else changes', () => {
    const store = openTab()
    rename(store, 'Mine')
    store.discardDraft('how-we-work')
    expect(flagship(store).draft).toBeNull()
    store.undo()
    expect(flagship(store).draft?.content.title.en).toBe('Mine')

    store.resetSample()
    rename(store, 'Newer')
    store.undo()
    expect(flagship(store).draft?.content.title.en).toBe('Newer')
  })

  it('keeps working when the browser refuses to store more', () => {
    const store = openTab()
    local.full = true
    rename(store, 'Only in memory')
    expect(store.getState().persistent).toBe(false)
    rename(store, 'Still editable')
    expect(flagship(store).draft?.content.title.en).toBe('Still editable')
  })
})

describe('damaged data', () => {
  const answerWithUnknownOption = () =>
    JSON.stringify(sampleWorkspace()).replace('"option":"operations"', '"option":"nobody"')

  it.each([
    ['text that is not JSON', '{"surveys":['],
    ['the wrong shape', '{"surveys":[{"id":1}]}'],
    ['an answer that does not fit its version', answerWithUnknownOption()],
    [
      'a response to a missing version',
      JSON.stringify(sampleWorkspace()).replace('"version":2', '"version":9'),
    ],
  ])('sets aside %s and loads the sample', (_name, raw) => {
    local.setItem(WORKSPACE_KEY, raw)
    const store = openTab()
    expect(store.getState()).toMatchObject({ recovered: true, workspace: sampleWorkspace() })
    expect(store.readDamaged()).toBe(raw)
    expect(openTab().getState().recovered).toBe(true)

    store.dismissRecovery()
    expect(store.getState().recovered).toBe(false)
    expect(local.getItem(DAMAGED_KEY)).toBeNull()
  })
})

describe('two tabs', () => {
  it('builds on what the other tab saved instead of overwriting it', () => {
    const author = openTab()
    const respondent = openTab()
    rename(author, 'From the author')
    const [opened] = findSurvey(respondent.getState().workspace, 'first-week')?.versions ?? []
    const sent = respondent.submit('first-week', {
      version: 1,
      publishedAt: opened?.publishedAt ?? '',
      lang: 'en',
      answers: {
        'desk-ready': { type: 'yesno', value: true },
        welcome: { type: 'scale', value: 5 },
      },
    })
    expect(sent.ok).toBe(true)

    const saved = openTab()
    expect(flagship(saved).draft?.content.title.en).toBe('From the author')
    expect(findSurvey(saved.getState().workspace, 'first-week')?.responses).toHaveLength(5)
  })

  it('refuses to publish a review that another tab has made outdated', () => {
    const first = openTab()
    const second = openTab()
    expect(first.publish('how-we-work', 3).ok).toBe(true)
    expect(second.publish('how-we-work', 3)).toEqual({ ok: false, reason: 'outdated' })
    expect(flagship(second).versions).toHaveLength(4)
  })

  it('drops an undo that would erase what another tab saved in the meantime', () => {
    const author = openTab()
    const respondent = openTab()
    author.discardDraft('how-we-work')
    rename(respondent, 'From the other tab')

    author.undo()
    expect(author.getState().undoable).toBeNull()
    expect(flagship(author).draft?.content.title.en).toBe('From the other tab')
    expect(flagship(openTab()).draft?.content.title.en).toBe('From the other tab')
  })

  it('tells listeners about a write from outside', () => {
    const watching = openTab()
    rename(openTab(), 'Elsewhere')
    let calls = 0
    const stop = watching.subscribe(() => (calls += 1))
    watching.onExternalWrite('unrelated')
    expect(calls).toBe(0)
    watching.onExternalWrite(WORKSPACE_KEY)
    stop()
    expect(calls).toBeGreaterThan(0)
    expect(flagship(watching).draft?.content.title.en).toBe('Elsewhere')
  })
})

describe('roles', () => {
  it('blocks editing, creating and publishing for an employee', () => {
    const store = openTab()
    store.setRole('employee')
    const before = store.getState().workspace

    store.editDraft('how-we-work', (content) => removeQuestion(content, 'team'))
    store.discardDraft('how-we-work')
    expect(store.createSurvey()).toBeNull()
    expect(store.publish('how-we-work', 3)).toEqual({ ok: false, reason: 'forbidden' })
    expect(store.getState().workspace).toEqual(before)
  })
})
