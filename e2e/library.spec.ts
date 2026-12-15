import { expect, test } from '@playwright/test'
test('filters the six Gulf countries, renders every published crest without image upload controls', async ({
  page,
}, info) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'EN', exact: true }).click()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await page.getByRole('button', { name: 'Clubs', exact: true }).click()
  await expect(page.locator('.library details')).toHaveCount(432)
  await expect(page.locator('.library img')).toHaveCount(38)
  await page
    .locator('.library img')
    .evaluateAll((imgs) => Promise.all(imgs.map((el) => (el as HTMLImageElement).decode())))
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: info.outputPath('library.png') })
  const filter = page.getByRole('combobox', { name: 'Filter by country' })
  for (const [country, count] of Object.entries({
    SA: 174,
    AE: 68,
    OM: 47,
    BH: 24,
    KW: 19,
    QA: 20,
  })) {
    await filter.selectOption(country)
    await expect(page.locator('.library details')).toHaveCount(count)
  }
  await filter.selectOption('OM')
  await page.getByRole('searchbox').fill('السيب')
  await page.locator('.library summary').click()
  await expect(page.locator('details')).toContainText('Facts only')
  await expect(page.locator('input[type=file]')).toHaveCount(0)
})
