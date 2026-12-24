import { expect, test, type Page } from '@playwright/test'

/** Answers the required questions of the flagship survey. */
async function answerSurvey(page: Page, fit: string) {
  const choose = (question: string, answer: string) =>
    page
      .getByRole('group', { name: question })
      .getByRole('radio', { name: answer, exact: true })
      .check({ force: true })
  await choose('Which team are you in?', 'Design')
  await choose('where do you work most days?', 'At home')
  await choose('How well does this setup work for you?', fit)
  await page.getByRole('button', { name: 'Send answers' }).click()
  await expect(page.getByRole('heading', { name: 'Thank you' })).toBeVisible()
}

/** Ranges are wrapped in direction isolates so they read correctly inside Arabic. */
const range = (text: string) => `\u2066${text}\u2069`

const resultFor = (page: Page, question: string) => page.getByRole('article', { name: question })

test('edit, weigh, publish, answer and see the results change', async ({ page }) => {
  await page.goto('/surveys/how-we-work')
  const fit = resultFor(page, 'How well does this setup work for you?')
  await expect(fit).toContainText('Current resultVersion 3')
  await expect(fit).toContainText('30 answered')

  await page.getByRole('link', { name: 'Edit', exact: true }).click()
  await page.getByRole('button', { name: /What is one thing you would change/ }).click()
  await page
    .getByRole('textbox', { name: 'Question', exact: true })
    .fill('What should change first?')
  await expect(page.getByRole('complementary')).toContainText('Question reworded')

  await page.getByRole('link', { name: 'Review and publish' }).click()
  const decision = page.getByRole('complementary')
  await expect(decision).toContainText(
    '30 answers leave the current result. 82 older answers come back into it.',
  )
  const publish = page.getByRole('button', { name: 'Publish version 4' })
  await expect(publish).toBeDisabled()
  await page.getByRole('checkbox', { name: /1 question can no longer be compared/ }).check()
  await publish.click()

  await expect(page.getByText('Version 4 is live.')).toBeVisible()
  await expect(fit).toContainText(`Current resultVersions ${range('1–2')}, 4`)
  await expect(fit).toContainText('82 answered')
  await expect(fit).toContainText(`Scale changed from ${range('0–10')} to ${range('1–5')}`)

  await page.getByRole('link', { name: 'Answer as a respondent' }).click()
  await answerSurvey(page, '5')
  await page.getByRole('link', { name: 'See them in the results' }).click()
  await expect(page.getByText('This is the response you just sent.')).toBeVisible()
  await expect(fit).toContainText('83 answered')
  await expect(page.getByText('Response 113 of 113, version 4')).toBeVisible()

  await page.reload()
  await expect(fit).toContainText('83 answered')
})

test('a response stays with the version the respondent opened', async ({ page, context }) => {
  await page.goto('/survey/how-we-work')
  await expect(page.getByText('Version 3', { exact: true })).toBeVisible()

  const author = await context.newPage()
  await author.goto('/surveys/how-we-work/publish')
  await author.getByRole('checkbox', { name: /no longer be compared/ }).check()
  await author.getByRole('button', { name: 'Publish version 4' }).click()
  await expect(author.getByText('Version 4 is live.')).toBeVisible()

  await expect(page.getByText(/A newer version went live/)).toBeVisible()
  await answerSurvey(page, '9')
  await page.getByRole('link', { name: 'See them in the results' }).click()
  await expect(page.getByText('version 3 This is the response you just sent.')).toBeVisible()
  await page.getByRole('button', { name: 'Read this response' }).click()
  await expect(page.getByRole('dialog')).toContainText('It arrived after version 4 went live')
  await expect(page.getByRole('dialog')).toContainText(`9 (${range('0–10')})`)
})

test('consent covers only the changes that were on screen', async ({ page }) => {
  await page.goto('/surveys/how-we-work/publish')
  const publish = page.getByRole('button', { name: 'Publish version 4' })
  await page.getByRole('checkbox').check()
  await expect(publish).toBeEnabled()

  await page.getByRole('radio', { name: 'No, start a separate result' }).check()
  await expect(page.getByRole('checkbox', { name: /2 questions/ })).not.toBeChecked()
  await expect(publish).toBeDisabled()
})

test('an unpublished title stays out of the results', async ({ page }) => {
  await page.goto('/surveys/how-we-work/edit')
  await page.getByRole('textbox', { name: 'Survey title' }).fill('Secret plans')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Secret plans')
  await page.getByRole('link', { name: 'Results', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How we work')
})

test('a reworded question can be declared a different one', async ({ page }) => {
  await page.goto('/surveys/how-we-work/publish')
  await page.getByRole('radio', { name: 'No, start a separate result' }).check()
  await expect(page.getByRole('complementary')).toContainText(
    '142 answers leave the current result.',
  )
  await page.getByRole('radio', { name: 'Yes, count old and new answers together' }).check()
  await expect(page.getByRole('complementary')).toContainText(
    '30 answers leave the current result.',
  )
})
