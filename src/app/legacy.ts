/** Addresses of the first release, which may still be bookmarked or linked. */
const PAGES: Record<string, string> = {
  '/login': '/',
  '/register': '/',
  '/profile': '/',
  '/settings': '/',
  '/admin': '/',
  '/admin/dashboard': '/',
  '/admin/advanced': '/',
  '/admin/survey-builder': '/',
  '/developer': '/',
  '/developer/dashboard': '/',
  '/developer/system-config': '/',
  '/employee': '/',
  '/employee/dashboard': '/',
  '/survey/preview': '/',
  '/survey/employee-satisfaction-2024': '/survey/how-we-work',
  '/survey/customer-feedback-alpha': '/survey/delivery-feedback',
  '/survey/safety-training-eval': '/survey/first-week',
  '/survey/new-product-feedback': '/',
  '/survey/q4-performance-review': '/',
}

const SURVEYS: Record<string, string> = {
  'survey-1': 'how-we-work',
  'survey-2': 'delivery-feedback',
  'survey-3': 'first-week',
}

export function redirectFor(pathname: string): string | null {
  const path = pathname.replace(/\/+$/, '')
  const page = PAGES[path]
  if (page) return page

  const [, section, id = ''] =
    /^\/(admin\/survey-builder|employee\/survey)\/([^/]+)$/.exec(path) ?? []
  if (!section) return null
  const survey = SURVEYS[id]
  if (!survey) return '/'
  return section === 'employee/survey' ? `/survey/${survey}` : `/surveys/${survey}/edit`
}
