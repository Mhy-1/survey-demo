export type Role = 'admin' | 'employee'

export type Action =
  'survey.answer' | 'survey.edit' | 'survey.publish' | 'results.read' | 'responses.read'

const ALLOWED: Record<Role, readonly Action[]> = {
  admin: ['survey.answer', 'survey.edit', 'survey.publish', 'results.read', 'responses.read'],
  employee: ['survey.answer', 'results.read'],
}

/** The only place that decides what a role may do. Routes, controls and commands all ask here. */
export function can(role: Role, action: Action): boolean {
  return ALLOWED[role].includes(action)
}

/** Below this, a number could point at one colleague. */
export const SMALLEST_GROUP = 5
