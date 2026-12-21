import { expect, test } from '@playwright/test'

/** The dashboard's heading is a greeting (Round 12 Home); every other page is titled by its section. */
const greeting = /^Good (morning|afternoon|evening)/
const sections = [
  'Dashboard',
  'Accounts',
  'Sites',
  'Proposals',
  'Orders',
  'Sales',
  'Reports',
  'Resources',
  'Users',
]

test('login form leads to the dashboard', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel('Email').fill('dealer@example.com')
  await page.getByLabel('Password', { exact: true }).fill('secret')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page.getByRole('heading', { level: 1, name: greeting })).toBeVisible()
  await expect(page.getByRole('button', { name: /Documents not sent/ })).toBeVisible()
})

test('every sidebar section opens its page', async ({ page }) => {
  await page.goto('/dashboard')
  const nav = page.getByRole('navigation', { name: 'Main' })
  for (const label of sections) {
    await nav.getByRole('link', { name: label, exact: true }).click()
    const name = label === 'Dashboard' ? greeting : label
    await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible()
  }
})

test('the prototype helper sits beside the light/dark button and fills in the login form', async ({
  page,
}) => {
  await page.goto('/login')
  const helper = page.getByRole('button', { name: 'Sign in as' })
  const toggle = page.getByRole('button', { name: /^Switch to (dark|light) mode$/ })
  const [h, t] = [await helper.boundingBox(), await toggle.boundingBox()]
  expect(Math.abs(h!.y - t!.y)).toBeLessThan(2)
  expect(h!.x + h!.width).toBeLessThan(t!.x)

  await helper.click()
  await page.getByRole('menuitem', { name: /Dana Dealer/ }).click()
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByLabel('Email')).toHaveValue('dana.dealer@example.com')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(
    page.getByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening), Dana$/ }),
  ).toBeVisible()
  await expect(page.getByRole('banner').getByRole('button', { name: 'Sign in as' })).toBeVisible()
})

test('opens an account from the list and jumps between its sections', async ({ page }) => {
  await page.goto('/accounts')
  const table = page.getByRole('table', { name: 'Accounts' })
  await table.getByRole('link').first().click()
  await expect(page).toHaveURL(/\/accounts\/C\d+\/overview$/)
  const menu = page.getByRole('navigation', { name: 'Account sections' })
  await menu.getByRole('link', { name: /^Files and notes/ }).click()
  await expect(page).toHaveURL(/\/notes$/)
  await expect(page.getByRole('heading', { level: 2, name: /^Files and notes/ })).toBeInViewport()
  await page.getByRole('button', { name: 'Design Request' }).click()
  await expect(page.getByText(/"Design Request" is being rebuilt/)).toBeVisible()
})
