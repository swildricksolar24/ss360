import { expect, test, type Page } from '@playwright/test'

/** Switches profile from the profile menu's sample profiles. Keeps what was changed before. */
async function signInAs(page: Page, name: RegExp) {
  await page.getByRole('button', { name: 'Your profile' }).click()
  await page.getByRole('menuitemradio', { name }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
}
const office = /Olive Porter/
const dealer = /Dana Dealer/
/** An order of the sample dealer's that is being reviewed. */
async function openReview(page: Page) {
  await page.getByRole('searchbox', { name: 'Search the dashboard' }).fill('Sample Solar')
  await page.getByRole('button', { name: /Orders Under Review/ }).click()
  const link = page.getByRole('table', { name: 'Orders Under Review' }).getByRole('link').first()
  const number = (await link.textContent())!
  await link.click()
  await expect(page.getByRole('tab', { name: 'Overview' })).toBeVisible()
  return number
}
const footer = (page: Page) => page.getByRole('group', { name: 'Order actions' })
const answer = (page: Page, question: RegExp, value: string) =>
  page.getByRole('group', { name: question }).getByRole('radio', { name: value, exact: true }).check()

test('every section of the Order Processor Admin opens', async ({ page }) => {
  await page.goto('/dashboard')
  await signInAs(page, office)
  const nav = page.getByRole('navigation', { name: 'Main' })
  for (const label of [
    'Installer Chat',
    'Request',
    'Orders',
    'Accounts',
    'Sites',
    'Proposals',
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

test('the office assigns an order, fills in the checklist and approves it', async ({ page }) => {
  await page.goto('/dashboard')
  await signInAs(page, office)
  await openReview(page)

  await footer(page).getByRole('button', { name: 'Assign to' }).click()
  const assign = page.getByRole('dialog', { name: /^Assign Order/ })
  await assign.getByRole('radio', { name: 'Farah Linden' }).check()
  await assign.getByRole('button', { name: 'Assign', exact: true }).click()
  await expect(footer(page)).toContainText('Farah Linden')

  await page.getByRole('tab', { name: 'Processing Checklist' }).click()
  await expect(footer(page).getByRole('button', { name: 'Save' })).toBeDisabled()
  // Everything still open gets its first answer, which is always the good one, except the change order.
  for (const group of await page
    .getByRole('form', { name: 'Processing Checklist' })
    .getByRole('group')
    .all()) {
    const text = await group.textContent()
    if (/change order|order approved/.test(text!)) continue
    await group.getByRole('radio', { name: 'Yes' }).check()
  }
  await answer(page, /Is a change order required/, 'No')
  await answer(page, /Is this order approved/, 'Yes')
  await footer(page).getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Order approved.')).toBeVisible()
  await expect(page.getByRole('radio').first()).toBeDisabled()
})

test('an order sent back by the office is fixed by the dealer, and reviewed again', async ({ page }) => {
  await page.goto('/dashboard')
  await signInAs(page, office)
  const number = await openReview(page)
  await page.getByRole('tab', { name: 'Processing Checklist' }).click()
  await answer(page, /Is this order approved/, 'No')
  await answer(page, /require attention from the Account Rep/, 'Yes')
  await footer(page).getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Order sent back to the Account Rep.')).toBeVisible()

  await signInAs(page, dealer)
  await page
    .getByRole('button', { name: /attention/i })
    .first()
    .click()
  await page.getByRole('link', { name: number }).first().click()
  // It opens on its proposal, where it can be sent in again.
  const actions = page.getByRole('group', { name: 'Proposal actions' })
  await actions.getByRole('button', { name: 'Submit Order' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Acknowledge and Submit' }).click()
  await expect(page.getByText('Order submitted.')).toBeVisible()

  await signInAs(page, office)
  await page.getByRole('searchbox', { name: 'Search the dashboard' }).fill(number)
  await page.getByRole('button', { name: /Orders Under Review/ }).click()
  await expect(page.getByRole('link', { name: number })).toBeVisible()
})

test("the office's pages fit a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/dashboard')
  await signInAs(page, office)
  await openReview(page)
  await page.getByRole('tab', { name: 'Processing Checklist' }).click()
  await expect(page.getByRole('form', { name: 'Processing Checklist' })).toBeVisible()
  const wider = () => page.locator('html').evaluate((el) => el.scrollWidth - el.clientWidth)
  expect(await wider()).toBeLessThanOrEqual(0)
})
