import { expect, it } from 'vitest'
import { redirectFor } from './legacy'

it.each([
  ['/login', '/'],
  ['/admin/dashboard/', '/'],
  ['/developer/system-config', '/'],
  ['/survey/employee-satisfaction-2024', '/survey/how-we-work'],
  ['/survey/q4-performance-review', '/'],
  ['/admin/survey-builder/survey-2', '/surveys/delivery-feedback/edit'],
  ['/admin/survey-builder/survey-1700000000000', '/'],
  ['/employee/survey/survey-3', '/survey/first-week'],
  ['/survey/how-we-work', null],
  ['/', null],
  ['/nowhere', null],
])('sends %s to %s', (from, to) => {
  expect(redirectFor(from)).toBe(to)
})
