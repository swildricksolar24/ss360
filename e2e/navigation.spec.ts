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

test('login form leads to the dashboard with the logo', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel('Email').fill('dealer@example.com')
  await page.getByLabel('Password', { exact: true }).fill('secret')
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page.getByRole('main').getByRole('img', { name: 'Solar Suite 360' })).toBeVisible()
})

test('every sidebar section opens its page', async ({ page }) => {
  await page.goto('/dashboard')
  const nav = page.getByRole('navigation', { name: 'Main' })
  for (const label of sections) {
    await nav.getByRole('link', { name: label }).click()
    await expect(page.getByRole('heading', { level: 1, name: label })).toBeVisible()
  }
})

test('the prototype helper shows on every page, signs in, and can be dragged', async ({ page }) => {
  await page.goto('/login')
  const helper = page.getByRole('complementary', { name: 'Prototype helper' })
  await expect(helper).toBeVisible()

  const grip = page.getByRole('button', { name: /Move helper/ })
  const before = await helper.boundingBox()
  const box = await grip.boundingBox()
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2)
  await page.mouse.down()
  await page.mouse.move(box!.x + 300, box!.y - 200, { steps: 5 })
  await page.mouse.up()
  const after = await helper.boundingBox()
  expect(after!.x).toBeGreaterThan(before!.x + 200)
  expect(after!.y).toBeLessThan(before!.y - 100)

  await page.getByRole('button', { name: 'Sign in as' }).click()
  await page.getByRole('menuitem', { name: /Dana Dealer/ }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page.getByText('Welcome back, Dana')).toBeVisible()
  await expect(helper).toBeVisible()
})
