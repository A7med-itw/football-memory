import { test, expect } from '@playwright/test'
for (const provider of ['Google', 'Apple']) {
  test('only enabled sign-in providers redirect through PKCE · ' + provider, async ({ page }) => {
    const key = provider.toLowerCase()
    await page.route('**/auth/v1/settings', (route) =>
      route.fulfill({ json: { external: { [key]: true } } }),
    )
    await page.route('**/auth/v1/authorize?**', (route) =>
      route.fulfill({ body: 'OAuth redirect intercepted' }),
    )
    await page.goto('./')
    await page.getByRole('button', { name: 'EN', exact: true }).click()
    const signIn = page.getByRole('button', { name: 'Sign in', exact: true })
    test.skip(!(await signIn.count()), 'Guest-only build')
    await signIn.click()
    await expect(page.locator('.provider')).toHaveCount(1)
    if (provider === 'Google')
      await expect(page.locator('.account-card a')).toHaveAttribute(
        'href',
        '/football-memory/privacy.html#en',
      )
    const redirect = page.waitForRequest('**/auth/v1/authorize?**')
    await page.getByRole('button', { name: 'Continue with ' + provider }).click()
    const params = new URL((await redirect).url()).searchParams
    expect(params.get('provider')).toBe(key)
    expect(params.get('redirect_to')).toMatch(/\/football-memory\/$/)
    expect(params.get('code_challenge_method')).toBe('s256')
    expect(params.get('code_challenge')).toBeTruthy()
  })
}
