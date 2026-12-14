import { expect, test } from '@playwright/test'
test('filters the six Gulf countries, renders every published crest and practices with a private image offline', async ({
  page,
  context,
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
  const upload = page.locator('input[type=file]')
  await upload.setInputFiles({
    name: 'invalid.png',
    mimeType: 'image/png',
    buffer: Buffer.from('<svg/>'),
  })
  await expect(page.getByRole('alert')).toBeVisible()
  await upload.setInputFiles('public/icon-192.png')
  await expect(page.locator('details')).toContainText('Device image')
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('.on-field img')).toHaveAttribute('src', /^data:image\/png;base64,/)
  await page.getByRole('button', { name: 'Type', exact: true }).click()
  await page.getByRole('textbox').fill('السيب')
  await page.getByRole('textbox').press('Enter')
  await expect(page.getByRole('status')).toContainText('Correct!')
  await page.getByRole('button', { name: 'Clubs', exact: true }).click()
  await page.getByRole('searchbox').fill('السيب')
  await page.locator('.library summary').click()
  await page.getByText('Remove image').click()
  await page.getByText('Confirm removal').click()
  await expect(page.locator('details')).toContainText('Facts only')
})
