import { expect, test } from '@playwright/test'
test('offline cold load, local grading, fact study and cached artwork', async ({
  page,
  context,
}) => {
  await page.goto('./')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('.on-field img')).toBeVisible()
  expect(
    await page.locator('.on-field img').evaluate((el) => (el as HTMLImageElement).naturalWidth),
  ).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'EN', exact: true }).click()
  await page.getByRole('button', { name: 'Facts', exact: true }).click()
  await expect(page.locator('.answer')).toHaveCount(4)
  await page.getByRole('button', { name: /Germany/ }).click()
  await expect(page.getByRole('status')).toContainText('Correct!')
  await page.reload()
  await expect(page.locator('.summary')).toContainText('10 XP')
  await context.setOffline(false)
  await expect(page.locator('.summary')).not.toContainText('Offline')
})
test('the bilingual privacy notice opens as a standalone page offline', async ({
  page,
  context,
}) => {
  await page.goto('./')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  const link = page.locator('footer a[href$="privacy.html"]')
  await expect(link).toHaveAttribute('href', '/football-memory/privacy.html')
  await context.setOffline(true)
  await page.goto('./privacy.html')
  await expect(page.locator('#ar h1')).toHaveText('سياسة الخصوصية')
  await page.getByText('English', { exact: true }).click()
  await expect(page.locator('#en h1')).toHaveText('Privacy Policy')
  await expect(page.locator('#en')).toHaveAttribute('dir', 'ltr')
})
