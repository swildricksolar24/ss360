import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

async function signInAsDrm(page: Page) {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Sign in as' }).click()
  await page.getByRole('menuitem', { name: /Sam Whitaker/ }).click()
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
}

test('every section of the DRM opens', async ({ page }) => {
  await signInAsDrm(page)
  const nav = page.getByRole('navigation', { name: 'Main' })
  for (const label of [
    'Installer Chat',
    'Accounts',
    'Sites',
    'Proposals',
    'Orders',
    'Sales',
    'Reports',
    'Resources',
    'Users',
    'Dashboard',
  ]) {
    await nav.getByRole('link', { name: label, exact: true }).click()
    // The menu calls the Chat page "Installer Chat".
    const heading = label === 'Installer Chat' ? 'Chat' : label
    await expect(page.getByRole('heading', { level: 1, name: heading, exact: true })).toBeVisible()
  }
})

test('the DRM exports the sales report to Excel', async ({ page }) => {
  await signInAsDrm(page)
  await page.getByRole('link', { name: 'Reports', exact: true }).click()
  // The Dashboard has an Actions button too, until Reports shows.
  await expect(page.getByRole('heading', { level: 1, name: 'Reports', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Actions', exact: true }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('menuitem', { name: 'Export To Excel' }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('Sales report December 2026.xlsx')
  // An Excel file is a zip, which starts with "PK".
  expect(
    readFileSync(await file.path())
      .subarray(0, 2)
      .toString(),
  ).toBe('PK')
})

test('the DRM searches for a customer, and follows an order that needs attention', async ({ page }) => {
  await signInAsDrm(page)
  await page.getByRole('combobox', { name: /^Search accounts/ }).fill('Abernathy')
  await page.getByRole('option', { name: /^Account #/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Avery Abernathy' })).toBeVisible()

  await page.goBack()
  await page.getByRole('button', { name: /requires attention/ }).click()
  await page
    .getByRole('table', { name: 'Order submitted requires attention' })
    .getByRole('link')
    .first()
    .click()
  await page.getByRole('tab', { name: 'Processing Checklist' }).click()
  await expect(page.getByRole('group', { name: 'Order actions' })).toHaveCount(0)
})

test("the DRM's dashboard fits a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await signInAsDrm(page)
  await page.getByRole('button', { name: /Sales commissions/ }).click()
  await expect(page.getByRole('table', { name: 'Sales commissions Last 15 days' })).toBeVisible()
  const wider = await page.locator('html').evaluate((el) => el.scrollWidth - el.clientWidth)
  expect(wider).toBeLessThanOrEqual(0)
})

test('the DRM writes to several people at once', async ({ page }) => {
  await signInAsDrm(page)
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Installer Chat' }).click()
  await page.getByRole('button', { name: 'Message Multiple Contacts' }).click()
  const picker = page.getByRole('dialog', { name: 'Select Contacts' })
  await picker.getByRole('checkbox', { name: /Dana Dealer/ }).check()
  await picker.getByRole('checkbox', { name: /Drew Halloran/ }).check()
  await picker.getByRole('button', { name: 'Create Message' }).click()
  await page.getByRole('textbox', { name: 'Message' }).fill('Happy new year!')
  await page.getByRole('button', { name: 'Send', exact: true }).click()
  await page.getByRole('link', { name: /^Campaign 2/ }).click()
  await expect(page.getByRole('region', { name: 'Conversation' }).getByText('Happy new year!')).toBeVisible()
  await page.getByRole('link', { name: /^Drew Halloran/ }).click()
  await expect(page.getByRole('article').filter({ hasText: 'Happy new year!' })).toBeVisible()
})
