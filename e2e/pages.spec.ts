import { AxeBuilder } from '@axe-core/playwright'
import { expect, test as base, type Page } from '@playwright/test'

/** Fails any test in this file whose page logs an error. */
const test = base.extend({
  page: async ({ page }, runTest) => {
    const errors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    page.on('pageerror', (error) => errors.push(error.message))
    await runTest(page)
    expect(errors).toEqual([])
  },
})

const PAGES = [
  '/',
  '/surveys/how-we-work',
  '/surveys/how-we-work/edit',
  '/surveys/how-we-work/publish',
  '/surveys/delivery-feedback/publish',
  '/survey/how-we-work',
  '/not-a-page',
]

for (const language of ['en', 'ar']) {
  for (const path of PAGES) {
    test(`${path} in ${language} is accessible and fits the screen`, async ({ page }) => {
      await page.addInitScript((lang) => {
        localStorage.setItem('same-thread:language', lang)
      }, language)
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('dir', language === 'ar' ? 'rtl' : 'ltr')

      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([])

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBe(0)
    })
  }
}

test('the first visit is in English and the switch to Arabic is remembered', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await page.getByRole('button', { name: 'العربية' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('ماذا يحدث للإجابات')

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await page.goto('/surveys/how-we-work/publish')
  await expect(page.getByRole('complementary')).toContainText('تخرج 30 إجابة من النتيجة الحالية')
})

test('damaged data is set aside and can be downloaded', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => {
    localStorage.setItem('same-thread:workspace:1', '{"surveys":[{"id":')
  })
  await page.reload()
  await expect(page.getByText(/could not be read, so the sample was loaded/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'How we work' })).toBeVisible()

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download the unreadable copy' }).click()
  expect((await download).suggestedFilename()).toBe('same-thread-damaged.txt')

  await page.getByRole('button', { name: 'Dismiss' }).click()
  await page.reload()
  await expect(page.getByText(/could not be read/)).toBeHidden()
})

test('an employee reads totals but not people, and cannot edit', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('radio', { name: 'Employee' }).check({ force: true })
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Surveys open to you')
  await expect(page.getByRole('listitem').locator('svg')).toHaveCount(0)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

  await page.goto('/surveys/how-we-work')
  await expect(page.getByText('You are reading totals.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Read this response' })).toBeHidden()
  await expect(page.getByText('Written answers are visible to admins only.')).toBeVisible()

  await page.goto('/surveys/first-week')
  await expect(page.getByText('Hidden for now. So few answers can be counted')).toHaveCount(4)

  await page.goto('/surveys/first-week/edit')
  await expect(page.getByRole('heading', { name: 'Employees cannot open this page' })).toBeVisible()
  await page.getByRole('button', { name: 'View as admin' }).click()
  await expect(page.getByRole('heading', { name: 'Your first week' })).toBeVisible()
})

test('a conditional question appears, disappears and is never demanded while hidden', async ({
  page,
}) => {
  await page.goto('/survey/delivery-feedback')
  const late = page.getByRole('group', { name: 'How late was it?' })
  await expect(late).toBeHidden()
  const onTime = page.getByRole('group', { name: 'Did your order arrive on time?' })
  await onTime.getByRole('radio', { name: 'No' }).check()
  await expect(late).toBeVisible()

  await page.getByRole('button', { name: 'Send answers' }).click()
  await expect(page.getByRole('alert')).toHaveText('2 questions still need an answer.')
  await expect(late.getByRole('radio').first()).toBeFocused()

  await onTime.getByRole('radio', { name: 'Yes' }).check()
  await expect(late).toBeHidden()
  await page
    .getByRole('group', { name: 'How carefully was it packed?' })
    .getByRole('radio', { name: '4' })
    .check({ force: true })
  await page.getByRole('button', { name: 'Send answers' }).click()
  await expect(page.getByRole('heading', { name: 'Thank you' })).toBeVisible()
})

test('a new survey can be written, published and answered', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'New survey' }).click()
  await page.getByRole('textbox', { name: 'Survey title' }).fill('Lunch')
  await page.getByRole('button', { name: 'Add a question' }).click()
  await page.getByRole('textbox', { name: 'Question', exact: true }).fill('What should we order?')

  await page.getByRole('link', { name: 'Review and publish' }).click()
  await page.getByRole('button', { name: 'Publish version 1' }).click()
  await page.getByRole('link', { name: 'Answer as a respondent' }).click()
  await page.getByRole('textbox', { name: /What should we order/ }).fill('Rice')
  await page.getByRole('button', { name: 'Send answers' }).click()
  await page.getByRole('link', { name: 'See them in the results' }).click()
  await expect(page.getByRole('article', { name: 'What should we order?' })).toContainText('Rice')
})

test('a draft that breaks a condition cannot be published', async ({ page }) => {
  await page.goto('/surveys/how-we-work/edit')
  await expect(
    page.getByRole('button', { name: /where do you work most days/ }).first(),
  ).toHaveAttribute('aria-expanded', 'true')
  await page.getByRole('button', { name: 'Remove', exact: true }).click()
  await page.getByRole('link', { name: 'Review and publish' }).click()
  await expect(page.getByText('Its condition depends on a question that was removed.')).toHaveCount(
    2,
  )
  await expect(page.getByRole('button', { name: 'Publish version 4' })).toBeDisabled()
})

test('threads can be walked with the keyboard', async ({ page }) => {
  await page.goto('/surveys/how-we-work')
  const slider = page.getByRole('slider', { name: 'Choose a response' })
  await slider.focus()
  await page.keyboard.press('Home')
  await expect(slider).toHaveAttribute('aria-valuetext', 'Response 1 of 112, version 1')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByText('Response 2 of 112, version 1')).toBeVisible()

  await page.getByRole('button', { name: 'Read this response' }).click()
  await expect(page.getByRole('heading', { name: 'Response 2' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('addresses from the first release still lead somewhere', async ({ page }) => {
  await page.goto('/admin/survey-builder/survey-1')
  await expect(page).toHaveURL('/surveys/how-we-work/edit')
  await page.goto('/survey/employee-satisfaction-2024')
  await expect(page).toHaveURL('/survey/how-we-work')
  await page.goto('/login')
  await expect(page).toHaveURL('/')
})

async function publishDraft(page: Page) {
  await page.goto('/surveys/how-we-work/publish')
  await page.getByRole('checkbox', { name: /no longer be compared/ }).check()
  await page.getByRole('button', { name: 'Publish version 4' }).click()
  await expect(page.getByText('Version 4 is live.')).toBeVisible()
}

async function answerRequired(page: Page) {
  const choose = (question: string, answer: string) =>
    page
      .getByRole('group', { name: question })
      .getByRole('radio', { name: answer, exact: true })
      .check({ force: true })
  await choose('Which team are you in?', 'Design')
  await choose('where do you work most days?', 'At home')
  await choose('How well does this setup work for you?', '5')
}

const HELP = 'What would help you do your best work?'
const focusRow = (page: Page) =>
  page
    .getByRole('article', { name: HELP })
    .getByRole('listitem')
    .filter({ hasText: 'A weekly focus day' })
    .first()

test('the first answer to a new option is not shown to an employee', async ({ page }) => {
  await publishDraft(page)
  await page.goto('/survey/how-we-work')
  await answerRequired(page)
  await page.getByRole('checkbox', { name: 'A weekly focus day' }).check()
  await page.getByRole('button', { name: 'Send answers' }).click()
  await expect(page.getByRole('heading', { name: 'Thank you' })).toBeVisible()

  await page.goto('/')
  await page.getByRole('radio', { name: 'Employee' }).check({ force: true })
  await page.goto('/surveys/how-we-work')
  const help = page.getByRole('article', { name: HELP })
  await expect(help).toContainText('84 answered')
  await expect(focusRow(page)).toContainText('Offered to fewer than 5 of the people counted so far')
  await expect(focusRow(page)).not.toContainText('%')
  await expect(help).toContainText('Version 4 is not counted here yet')
  // Other questions depend on this one, so its single new answer waits as well.
  const place = page.getByRole('article', { name: /where do you work most days/ })
  await expect(place).toContainText('112 answered')
  await expect(place).toContainText('Version 4 is not counted here yet')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('an option nobody has been offered yet has no share', async ({ page }) => {
  await publishDraft(page)
  await expect(focusRow(page)).toContainText('Nobody who answered has been offered this yet')
  await expect(focusRow(page)).not.toContainText('%')
})

test('a form opened before a reset cannot answer a later version with the same number', async ({
  page,
  context,
}) => {
  await publishDraft(page)
  await page.goto('/survey/how-we-work')
  await expect(page.getByText('Version 4', { exact: true })).toBeVisible()

  const author = await context.newPage()
  await author.goto('/')
  await author.getByRole('button', { name: 'Reset sample data' }).click()
  await publishDraft(author)

  await answerRequired(page)
  await page.getByRole('button', { name: 'Send answers' }).click()
  await expect(page.getByRole('alert')).toContainText('the survey changed')
})

test('two options with the same text do not confuse the preview', async ({ page }) => {
  await page.goto('/surveys/how-we-work/edit')
  await page.getByRole('button', { name: /Which team are you in/ }).click()
  await page.getByRole('button', { name: 'Preview' }).click()
  const radios = page.getByRole('group', { name: /Which team are you in/ }).getByRole('radio')
  await page.getByRole('textbox', { name: 'Option 2' }).fill('Studio')
  await page.getByRole('textbox', { name: 'Option 3' }).fill('Studio')
  await page.getByRole('textbox', { name: 'Option 1' }).fill('Product')
  await expect(page.getByRole('radio', { name: 'Product' })).toBeVisible()
  await expect(radios).toHaveCount(4)
})

test('a page restored by the Back button reads storage again', async ({ page }) => {
  await page.goto('/surveys/how-we-work/edit')
  await page.getByRole('textbox', { name: 'Survey title' }).fill('First name')
  await page.evaluate(() => {
    const key = 'same-thread:workspace:1'
    const saved = localStorage.getItem(key) ?? ''
    localStorage.setItem(key, saved.replace('First name', 'Second name'))
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Second name')
})

test('the suite runs under the policy the site is deployed with', async ({ page }) => {
  const response = await page.goto('/surveys/how-we-work')
  expect(response?.headers()['content-security-policy']).toContain("default-src 'self'")
})
