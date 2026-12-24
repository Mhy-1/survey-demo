import { describe, expect, it } from 'vitest'
import { can, type Action } from './policy'

describe('can', () => {
  it.each<[Action, boolean, boolean]>([
    ['survey.answer', true, true],
    ['results.read', true, true],
    ['responses.read', true, false],
    ['survey.edit', true, false],
    ['survey.publish', true, false],
  ])('%s: admin %s, employee %s', (action, admin, employee) => {
    expect(can('admin', action)).toBe(admin)
    expect(can('employee', action)).toBe(employee)
  })
})
