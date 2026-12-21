import { expect, test } from '@playwright/test'

const sections = [
  'Dashboard',
  'Chat',
  'Requests',
  'Orders',
  'Accounts',
  'Sites',
  'Proposals',
  'Sales',
  'Reports',
  'Resources',
  'Users',
]

test('login leads to the dashboard', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Sign In' }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
})

test('every sidebar section opens its page', async ({ page }) => {
  await page.goto('/dashboard')
  const nav = page.getByRole('navigation', { name: 'Main' })
  for (const label of sections) {
    await nav.getByRole('link', { name: label }).click()
    await expect(page.getByRole('heading', { level: 1, name: label })).toBeVisible()
  }
})
