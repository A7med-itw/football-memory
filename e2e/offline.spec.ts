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
