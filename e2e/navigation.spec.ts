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

test('forgot password sets a new password and returns to sign in', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Email').fill('dealer@example.com')
  await page.getByRole('link', { name: 'Forgot password?' }).click()
  await expect(page).toHaveURL(/\/forgotpassword$/)
  await expect(page.getByLabel('Email')).toHaveValue('dealer@example.com')
  await page.getByRole('button', { name: 'Send reset link' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Check your email' })).toBeVisible()
  await page.getByRole('link', { name: 'Open the reset link' }).click()
  await page.getByLabel('New password', { exact: true }).fill('sample-password')
  await page.getByLabel('Confirm new password', { exact: true }).fill('sample-password')
  await page.getByRole('button', { name: 'Save new password' }).click()
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByText(/Your password is changed/)).toBeVisible()
})

test('registering for an account sends the application and returns to sign in', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('link', { name: 'Register for an account' }).click()
  await expect(page).toHaveURL(/\/register$/)
  const fill = (name: string, value: string) => page.getByRole('textbox', { name, exact: true }).fill(value)
  const choose = async (name: string, option: string) => {
    await page.getByRole('combobox', { name, exact: true }).click()
    await page.getByRole('option', { name: option, exact: true }).click()
  }
  await fill('Company name', 'Sample Solar Co.')
  await fill('Address line 1', '100 Example Street')
  await fill('City', 'Phoenix')
  await choose('State', 'Arizona')
  await fill('ZIP code', '85000')
  await fill('EIN', '00-0000000')
  await choose('Registration state', 'Arizona')
  await fill('First name', 'Dana')
  await fill('Last name', 'Dealer')
  await fill('Email', 'dana.dealer@example.com')
  await page.getByRole('button', { name: 'Submit application' }).click()
  await expect(page.getByText('Enter a 10-digit phone number')).toBeVisible()
  await fill('Phone', '(602) 555-0100')
  await page.getByRole('button', { name: 'Submit application' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Application sent' })).toBeVisible()
  await page.getByRole('link', { name: 'Back to sign in' }).click()
  await expect(page.getByLabel('Email')).toHaveValue('dana.dealer@example.com')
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

test('the left menu minimizes to icons and stays that way', async ({ page }) => {
  await page.goto('/dashboard')
  const menu = page.getByRole('navigation', { name: 'Main' })
  const width = () => menu.evaluate((el) => el.getBoundingClientRect().width)
  await expect.poll(width).toBe(216)
  await menu.getByRole('button', { name: 'Minimize menu' }).click()
  await expect.poll(width).toBe(72)
  await expect(menu.getByText('Accounts', { exact: true })).toBeHidden()

  await menu.getByRole('link', { name: 'Accounts' }).click()
  await expect(page).toHaveURL(/\/accounts$/)
  await page.reload()
  await expect.poll(width).toBe(72)
  await menu.getByRole('button', { name: 'Expand menu' }).click()
  await expect.poll(width).toBe(216)
  await expect(menu.getByText('Accounts', { exact: true })).toBeVisible()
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
