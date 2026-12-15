import { expect, test } from '@playwright/test'
import published from '../src/content/clubs.json' with { type: 'json' }

test('every published club has its reviewed crest online and offline without upload controls', async ({
  page,
  context,
}, info) => {
  await page.goto('./')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await page.getByRole('button', { name: 'الأندية', exact: true }).click()
  const entries = page.locator('.library details')
  const images = page.locator('.library summary img')
  const checkCrests = async () => {
    await expect(entries).toHaveCount(published.length)
    await expect(images).toHaveCount(published.length)
    const files = await images.evaluateAll((imgs) =>
      Promise.all(
        imgs.map(async (el) => {
          const image = el as HTMLImageElement
          await image.decode()
          return image.naturalWidth > 0 && image.naturalHeight > 0 && image.getAttribute('src')
        }),
      ),
    )
    expect(files).toEqual(published.map((c) => '/football-memory/crests/' + c.crests[0].file))
    await expect(page.locator('input[type=file]')).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  await checkCrests()
  await page.screenshot({ path: info.outputPath('library.png') })
  await expect(page.locator('footer')).toContainText('football-logos.cc')
  await page.getByRole('button', { name: 'EN', exact: true }).click()
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: 'Clubs', exact: true }).click()
  await checkCrests()
  const filter = page.getByRole('combobox', { name: 'Filter by country' })
  for (const [country, count] of Object.entries({ SA: 30, AE: 17, BH: 1, KW: 1, QA: 20 })) {
    await filter.selectOption(country)
    await expect(entries).toHaveCount(count)
  }
  await filter.selectOption('')
  await page.getByRole('searchbox').fill('السيب')
  await expect(entries).toHaveCount(0)
  await page.getByRole('searchbox').fill('كاظمة')
  await page.locator('.library summary').click()
  await expect(entries).toHaveCount(1)
  await expect(entries.getByRole('link', { name: /football-logos.cc/ })).toHaveAttribute(
    'href',
    'https://football-logos.cc/ar/kuwait/kazma-sc/',
  )
  await expect(page.locator('input[type=file]')).toHaveCount(0)
})
