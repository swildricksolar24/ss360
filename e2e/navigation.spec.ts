/// <reference lib="dom" />
import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { layout } from '../src/theme/tokens.ts'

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
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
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
  await expect.poll(width).toBe(layout.sideNavWidth)
  await menu.getByRole('button', { name: 'Minimize menu' }).click()
  await expect.poll(width).toBe(layout.sideNavCollapsedWidth)
  await expect(menu.getByText('Accounts', { exact: true })).toBeHidden()

  await menu.getByRole('link', { name: 'Accounts' }).click()
  await expect(page).toHaveURL(/\/accounts$/)
  await page.reload()
  await expect.poll(width).toBe(layout.sideNavCollapsedWidth)
  await menu.getByRole('button', { name: 'Expand menu' }).click()
  await expect.poll(width).toBe(layout.sideNavWidth)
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
  await page.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(
    page.getByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening), Dana$/ }),
  ).toBeVisible()
  // Signed in, the profile menu lists the same profiles.
  await expect(page.getByRole('button', { name: 'Your profile' })).toContainText('Dana Dealer')
})

test('opens an account from the list and moves around with its own menu', async ({ page }) => {
  await page.goto('/accounts')
  const table = page.getByRole('table', { name: 'Accounts' })
  await table.getByRole('link').first().click()
  await expect(page).toHaveURL(/\/accounts\/C\d+\/details$/)
  const menu = page.getByRole('navigation', { name: 'Account' })
  // The account is one page: an item scrolls to its part, and lights up.
  for (const name of ['Proposals', 'Files']) {
    const item = menu.getByRole('link', { name: new RegExp(`^${name}`) })
    await item.click()
    await expect(page.getByRole('table', { name })).toBeInViewport()
    await expect(item).toHaveAttribute('aria-current', 'location')
    await expect(page).toHaveURL(/\/details$/)
  }
  // By keyboard: Tab moves down the menu, Enter goes to that part.
  await menu.getByRole('link', { name: /^Proposals/ }).focus()
  // Past Design Requests, to Orders.
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.locator('#account-orders')).toBeFocused()
  await expect(page.getByRole('table', { name: 'Orders' })).toBeInViewport()
  // A part's own address starts there, also after a reload, and Back leaves it.
  await page.goto(page.url().replace(/details$/, 'files'))
  await expect(page.getByRole('table', { name: 'Files' })).toBeInViewport()
  await page.reload()
  await expect(page.getByRole('table', { name: 'Files' })).toBeInViewport()
  await page.goBack()
  await expect(page).toHaveURL(/\/details$/)
  await page.getByRole('button', { name: 'More for this account' }).click()
  await page.getByRole('menuitem', { name: 'STF Credit Check' }).click()
  await expect(page.getByText(/"STF Credit Check" is being rebuilt/)).toBeVisible()
})

test('a part picked the moment an account opens is not scrolled away from', async ({ page }) => {
  await page.goto('/accounts')
  await page.getByRole('table', { name: 'Accounts' }).getByRole('link').first().waitFor()
  // From inside the page: Playwright's own clicks can come too late to be this quick.
  await page.evaluate(async () => {
    document.querySelector<HTMLElement>('table[aria-label="Accounts"] a')!.click()
    const item = () =>
      document.querySelector<HTMLElement>('nav[aria-label="Account"] a[href="#account-proposals"]')
    while (!item() || !document.getElementById('account-proposals')) await new Promise(requestAnimationFrame)
    item()!.click()
  })
  // The details load a moment later and push the table down.
  await expect(page.getByRole('form', { name: 'Project Details' })).toBeVisible()
  await page.waitForTimeout(1500)
  await expect(page.getByRole('table', { name: 'Proposals' })).toBeInViewport()
})

test('checked accounts can be deactivated, activated, transferred and downloaded', async ({ page }) => {
  await page.goto('/accounts')
  const table = page.getByRole('table', { name: 'Accounts' })
  const search = page.getByRole('searchbox', { name: 'Search accounts' })
  const row = table.getByRole('row').nth(1)
  // What can be done to checked rows is in the bar over them.
  const act = (name: string) => page.getByRole('button', { name, exact: true }).click()

  // The list opens on active accounts.
  await page.getByRole('button', { name: 'Filter' }).click()
  await page.getByRole('button', { name: /^All \d+$/ }).click()
  await page.getByRole('button', { name: 'Done' }).click()
  await search.fill('Avery Ashford')
  await row.getByRole('checkbox').check()
  await search.fill('Blake Bramble')
  await row.getByRole('checkbox').check()
  await act('Deactivate')
  await page.getByRole('button', { name: 'Deactivate' }).click()
  await expect(page.getByText('2 accounts deactivated')).toBeVisible()
  await expect(row.getByText('Inactive')).toBeVisible()

  await row.getByRole('checkbox').check()
  await act('Activate')
  await page.getByRole('button', { name: 'Activate', exact: true }).click()
  await expect(page.getByText('1 account activated')).toBeVisible()
  await expect(row.getByText('Active', { exact: true })).toBeVisible()

  await row.getByRole('checkbox').check()
  await act('Transfer')
  await page.getByRole('radio', { name: /Sam Whitaker/ }).check()
  await page.getByRole('button', { name: 'Transfer' }).click()
  await expect(page.getByText('1 account transferred to Sam Whitaker')).toBeVisible()
  await expect(row.getByText('Sam Whitaker')).toBeVisible()

  await row.getByRole('checkbox').check()
  const download = page.waitForEvent('download')
  await act('Download')
  const file = await download
  expect(file.suggestedFilename()).toBe('Accounts.csv')
  const lines = readFileSync(await file.path(), 'utf8')
    .trimEnd()
    .split('\r\n')
  expect(lines).toHaveLength(2)
  expect(lines[1]).toContain('Blake Bramble')
  expect(lines[1]).toContain('Sam Whitaker')
})

test('columns can be hidden and dragged, and stay that way', async ({ page }) => {
  await page.goto('/accounts')
  const headings = page.getByRole('table', { name: 'Accounts' }).getByRole('columnheader')
  await page.getByRole('button', { name: 'Actions' }).click()
  await page.getByRole('menuitem', { name: 'Manage Columns' }).click()
  await page.getByRole('checkbox', { name: 'Phone' }).uncheck()

  // Drag Status up to just above Source.
  const handle = page.getByRole('button', { name: 'Move Status' })
  await handle.scrollIntoViewIfNeeded()
  const from = (await handle.boundingBox())!
  const to = (await page.getByRole('button', { name: 'Move Source' }).boundingBox())!
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 })
  // The list catches up a moment after the mouse, so wait until Status is in Source's place.
  await expect(page.getByText(/^Status moved to position 8\b/)).toBeAttached()
  await page.mouse.up()
  await page.getByRole('button', { name: 'Apply' }).click()

  const expected = ['Account #', 'Name', 'Email', 'Account Rep', 'Status', 'Source', 'Sites', 'Last Modified']
  await expect(headings).toHaveText(expected)
  await page.reload()
  await expect(headings).toHaveText(expected)
})

test('an account with several sites switches between them and remembers the site', async ({ page }) => {
  await page.goto('/accounts')
  await page.getByRole('searchbox', { name: 'Search accounts' }).fill('Marlow Finch')
  await page
    .getByRole('table', { name: 'Accounts' })
    .getByRole('row')
    .nth(1)
    .getByRole('link')
    .first()
    .click()
  // The site switch, at the top of the account menu's Site part. It opens on the site that needs you.
  const site = page.getByRole('navigation', { name: 'Account' }).getByRole('button', { name: /^Site: / })
  const address = page.getByRole('textbox', { name: /^Address/ })
  await expect(site).toHaveAccessibleName(/3318 Cholla St.*needs you/)
  await expect(address).toHaveValue('3318 Cholla St')

  await site.click()
  await page.getByRole('menuitem', { name: /6042 Agave Trl/ }).click()
  await expect(address).toHaveValue('6042 Agave Trl')
  await page.reload()
  await expect(site).toHaveAccessibleName(/6042 Agave Trl/)
  await expect(address).toHaveValue('6042 Agave Trl')
})

test('an account has its own menu beside the main one, and the two take turns', async ({ page }) => {
  await page.goto('/accounts/C1000130/details')
  const main = page.getByRole('navigation', { name: 'Main' })
  const menu = page.getByRole('navigation', { name: 'Account' })
  const inMain = main.getByRole('navigation', { name: 'Account' })
  const width = (nav: typeof menu) => () => nav.evaluate((el) => el.getBoundingClientRect().width)
  // The account's menu is open, 8px from the main one, which is folded.
  await expect(menu.getByRole('link', { name: 'Orders (1), needs changes' })).toBeVisible()
  await expect(inMain).toHaveCount(0)
  await expect.poll(width(menu)).toBe(layout.accountMenuWidth)
  await expect.poll(width(main)).toBe(layout.sideNavCollapsedWidth)
  const gap = (await menu.boundingBox())!.x - ((await main.boundingBox())!.x + layout.sideNavCollapsedWidth)
  expect(gap).toBe(8)

  // Opening the main one folds the account's to its icons; ] opens it again.
  await main.getByRole('button', { name: 'Expand menu' }).click()
  await expect.poll(width(main)).toBe(layout.sideNavWidth)
  await expect.poll(width(menu)).toBe(layout.sideNavCollapsedWidth)
  await expect(menu.getByText('Activity Log', { exact: true })).toBeHidden()
  await page.locator('main').click({ position: { x: 4, y: 4 } })
  await page.keyboard.press(']')
  await expect.poll(width(menu)).toBe(layout.accountMenuWidth)
  await expect.poll(width(main)).toBe(layout.sideNavCollapsedWidth)

  // Small tablets: icons under Accounts, named on focus.
  await page.setViewportSize({ width: 768, height: 900 })
  await expect(inMain.getByText('Activity Log')).toHaveCount(0)
  await inMain.getByRole('link', { name: /^Files/ }).focus()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('tooltip', { name: 'Notes' })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.locator('#account-notes')).toBeFocused()
  await expect(page.getByRole('table', { name: 'Notes' })).toBeInViewport()

  // Other pages don't have it.
  await main.getByRole('link', { name: 'Accounts' }).click()
  await expect(menu).toHaveCount(0)
})

test('a link to one part of an account lands on it on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/accounts/C1000115/orders')
  await expect(page.getByRole('heading', { level: 1 })).toBeAttached()
  await page.waitForLoadState('networkidle')
  const menu = page.getByRole('navigation', { name: 'Account' })
  const open = menu.getByRole('link', { name: /^Orders/ })
  await expect(open).toHaveAttribute('aria-current', 'location')
  await expect(open).toBeInViewport()
  await expect(page.getByRole('table', { name: 'Orders' })).toBeInViewport()
})

test('a dealer can send a design request from an account', async ({ page }) => {
  await page.goto('/accounts/C1000130/details')
  await page.getByRole('button', { name: 'More for this account' }).click()
  await page.getByRole('menuitem', { name: 'Design Request' }).click()
  const form = page.getByRole('dialog', { name: 'Design Request' })
  await form.getByText('Battery Only', { exact: true }).click()
  await expect(form.getByRole('textbox', { name: /^Panel Qty/ })).toHaveCount(0)
  await form.getByRole('textbox', { name: /^Battery Qty/ }).fill('2')
  await form.getByRole('button', { name: 'Submit Request' }).click()
  await expect(form).toHaveCount(0)
  await expect(page.getByText('Design request sent for 3318 Cholla St.')).toBeAttached()
})

test('a dealer can ask for a site survey from an account', async ({ page }) => {
  await page.goto('/accounts/C1000130/details')
  await page.getByRole('button', { name: 'More for this account' }).click()
  await page.getByRole('menuitem', { name: 'Survey Request' }).click()
  const form = page.getByRole('dialog', { name: 'Site Survey Request' })
  await form.getByRole('textbox', { name: /^Note/ }).fill('Call before visiting')
  await form.getByRole('button', { name: 'Submit Request' }).click()
  await expect(form).toHaveCount(0)
  await expect(page.getByText('Site survey request sent for 3318 Cholla St.')).toBeAttached()
})

test('a dealer can add a site to an account', async ({ page }) => {
  await page.goto('/accounts/C1000130/details')
  // Exactly: the site switch in the menu can add one too.
  await page.getByRole('button', { name: 'Add Site', exact: true }).click()
  const form = page.getByRole('dialog', { name: 'Add New Site' })
  await form.getByRole('textbox', { name: /^Address/ }).fill('410 Palo Verde Ln')
  await form.getByRole('textbox', { name: /^City/ }).fill('Tempe')
  await form.getByRole('combobox', { name: /^State/ }).click()
  await page.getByRole('option', { name: 'Arizona' }).click()
  await form.getByRole('textbox', { name: /^Zip/ }).fill('85282')
  await expect(form.getByRole('combobox', { name: /^Utility/ })).toHaveText('Salt River Project')
  await form.getByRole('combobox', { name: /^Rate Plan/ }).click()
  await page.getByRole('option', { name: 'Basic (sample)' }).click()
  await form.getByRole('button', { name: 'Add Site' }).click()
  await expect(page).toHaveURL(/site=130-0030-04$/)
  await page
    .getByRole('navigation', { name: 'Account' })
    .getByRole('button', { name: /^Site: / })
    .click()
  // The four sites (the one on screen and the three opened last), See All Sites, Add Site and Delete Site.
  const menu = page.getByRole('menu', { name: 'Sites' })
  await expect(menu.getByRole('menuitem')).toHaveCount(7)
  await expect(menu.getByRole('menuitem', { name: 'See All Sites (4)' })).toBeVisible()
  await expect(menu.getByRole('menuitem', { name: 'Delete Site' })).toBeVisible()
})

test("a dealer edits a site's details right on the account page", async ({ page }) => {
  await page.goto('/accounts/C1000130/details?site=130-0030-02')
  const address = page.getByRole('textbox', { name: /^Address/ })
  await expect(address).toHaveValue('6042 Agave Trl')
  await expect(page.getByRole('button', { name: 'Save Changes' })).toHaveCount(0)
  await address.fill('77 Copper Ridge Ave')
  // Clear of the Save bar.
  const field = (await address.boundingBox())!
  const bar = (await page.getByRole('group', { name: 'Form actions' }).boundingBox())!
  expect(field.y + field.height).toBeLessThan(bar.y)
  await page.getByRole('button', { name: 'Save Changes' }).click()
  await expect(page.getByText('Project details saved.')).toBeVisible()
  await expect(address).toHaveValue('77 Copper Ridge Ave')
  // The account menu takes you down the same page to a table, and lights it.
  const notes = page.getByRole('navigation', { name: 'Account' }).getByRole('link', { name: /^Notes/ })
  await notes.click()
  await expect(page.getByRole('table', { name: 'Notes' })).toBeInViewport()
  await expect(notes).toHaveAttribute('aria-current', 'location')
  await expect(page).toHaveURL(/\/accounts\/C1000130\/details\?site=130-0030-02$/)
})

test('the monthly usage table scrolls sideways on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/accounts/C1000130/details?site=130-0030-02&edit=true')
  await page.getByText('Detail', { exact: true }).click()
  const table = page.getByRole('table', { name: 'Monthly usage' })
  const last = table.getByRole('textbox', { name: 'January Demand kW' })
  await expect(last).not.toBeInViewport()
  await last.focus()
  await expect(last).toBeInViewport()
  // The month stays in view next to it.
  await expect(table.getByRole('rowheader', { name: 'January' })).toBeInViewport()
})

test('the profile card sits under the logo, shows who is signed in, and signs out', async ({ page }) => {
  await page.goto('/orders')
  const menu = page.getByRole('navigation', { name: 'Main' })
  const profile = menu.getByRole('button', { name: 'Your profile' })
  const logo = menu.getByRole('img', { name: 'Solar Suite 360' })
  expect((await profile.boundingBox())!.y).toBeGreaterThan((await logo.boundingBox())!.y)
  await expect(profile).toContainText('Dana Dealer')
  await profile.click()
  await expect(page.getByText('dana.dealer@example.com')).toBeVisible()
  await page.getByRole('menuitem', { name: 'Software Update' }).click()
  await page.getByRole('dialog', { name: 'Software Updates' }).getByRole('button', { name: 'Close' }).click()
  await expect(profile).toBeFocused()
  await profile.click()
  await page.getByRole('menuitem', { name: 'Sign Out' }).click()
  await expect(page).toHaveURL(/\/login$/)
})

test('a dealer can change their settings', async ({ page }) => {
  await page.goto('/orders')
  const profile = page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Your profile' })
  await profile.click()
  await page.getByRole('menuitem', { name: 'Settings' }).click()
  await expect(page).toHaveURL(/\/settings\/dealer$/)
  await page.getByRole('textbox', { name: /^Name( \*)?$/ }).fill('Robin Sample')
  await page.getByRole('tab', { name: 'System' }).click()
  // Asks first, because the name isn't saved yet.
  await page.getByRole('dialog').getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page).toHaveURL(/\/settings\/system$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeInViewport()
  await page.getByRole('tab', { name: 'Proposals' }).click()
  await page.getByRole('radio', { name: 'Template 2' }).check()
  await page.getByRole('button', { name: 'Save Changes' }).click()
  await expect(page.getByText('Settings saved.')).toBeVisible()
  await expect(profile).toContainText('Robin Sample')
})

test('a dealer can add a user with their own permissions, and edit them', async ({ page }) => {
  await page.goto('/users')
  await page.getByRole('button', { name: 'Add User' }).click()
  const form = page.getByRole('dialog', { name: 'Add User' })
  await form.getByRole('textbox', { name: /^Name/ }).fill('Pat Sample')
  await form.getByRole('textbox', { name: /^Email/ }).fill('pat.sample@example.com')
  await form.getByRole('textbox', { name: /^Phone/ }).fill('480-555-0199')
  await form.getByRole('tab', { name: 'System Settings' }).click()
  await form.getByRole('button', { name: 'Commercial' }).scrollIntoViewIfNeeded()
  await form.getByRole('tab', { name: 'Config Settings' }).click()
  await expect(form.getByRole('heading', { name: 'Permissions' })).toBeInViewport()
  await form.getByRole('checkbox', { name: 'Reports: Read' }).check()
  await form.getByRole('textbox', { name: /^Role Name/ }).fill('Night Crew')
  await form.getByRole('button', { name: 'Add User' }).click()
  await expect(form).toHaveCount(0)
  await expect(page.getByRole('row', { name: /Pat Sample/ })).toContainText('Night Crew')

  // Their name opens them again, with what was saved.
  await page.getByRole('button', { name: 'Pat Sample', exact: true }).click()
  const edit = page.getByRole('dialog', { name: 'Edit User' })
  await expect(edit.getByRole('combobox', { name: /^Role/ })).toHaveText('Night Crew')
  await edit.getByRole('textbox', { name: /^Name/ }).fill('Pat Changed')
  await edit.getByRole('button', { name: 'Save Changes' }).click()
  await expect(edit).toHaveCount(0)
  const row = page.getByRole('button', { name: 'Pat Changed', exact: true })
  await expect(row).toBeVisible()
  await expect(row).toBeFocused()
})

test('a dealer can add an account and its first site', async ({ page }) => {
  await page.goto('/dashboard')
  await page.getByRole('button', { name: 'Add Account' }).click()
  const form = page.getByRole('dialog', { name: 'Add Account' })
  await form.getByRole('textbox', { name: /^Legal Name/ }).fill('Pat Sample')
  await form.getByRole('textbox', { name: /^Email/ }).fill('pat.sample@example.com')
  await form.getByRole('textbox', { name: /^Phone/ }).fill('480-555-0199')
  await expect(form.getByRole('checkbox', { name: 'SMS Opt-In' })).toBeChecked()
  await form.getByRole('button', { name: 'Next' }).click()

  const site = form
  await site.getByRole('textbox', { name: /^Address/ }).fill('410 Palo Verde Ln')
  await site.getByRole('textbox', { name: /^City/ }).fill('Tempe')
  await site.getByRole('combobox', { name: /^State/ }).click()
  await page.getByRole('option', { name: 'Arizona' }).click()
  await site.getByRole('textbox', { name: /^Zip/ }).fill('85282')
  await site.getByRole('combobox', { name: /^Rate Plan/ }).click()
  await page.getByRole('option', { name: 'Basic (sample)' }).click()
  await form.getByRole('button', { name: 'Create Account' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Pat Sample' })).toBeVisible()
  await expect(page.getByText('Pat Sample was added.')).toBeAttached()
  await expect(page.getByText('pat.sample@example.com · (480) 555-0199')).toBeVisible()
  await expect(
    page.getByRole('region', { name: 'Address' }).getByRole('textbox', { name: /^Address/ }),
  ).toHaveValue('410 Palo Verde Ln')
})

test('a dealer can add a proposal', async ({ page }) => {
  await page.goto('/accounts/C1000130/details?site=130-0030-03')
  // The account card's button; the Proposals table has one too.
  await page
    .getByRole('group', { name: 'Add to the account' })
    .getByRole('button', { name: 'Add Proposal' })
    .click()
  await page.getByRole('dialog', { name: 'Add Proposal' }).getByRole('button', { name: 'Solar' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'New Proposal' })).toBeInViewport()
  await page.getByRole('button', { name: 'Add Array' }).click()
  await page.getByRole('textbox', { name: /^Qty/ }).fill('20')
  await page.getByRole('combobox', { name: /^Install Type/ }).click()
  await page.getByRole('option', { name: 'Concrete Tile' }).click()
  // The totals stay in view while the form scrolls.
  await page.getByRole('button', { name: 'Add Battery' }).click()
  const catalog = page.getByRole('dialog', { name: 'Battery' })
  await catalog.getByRole('checkbox', { name: 'Home battery, 10 kWh (sample)' }).check()
  await catalog.getByRole('button', { name: 'Save' }).click()
  await expect(catalog).toHaveCount(0)
  await expect(
    page.getByLabel('Panels + Inverters in this build').getByText('8.2 kW', { exact: true }),
  ).toBeInViewport()
  await page.getByRole('button', { name: 'Save proposal' }).click()
  await expect(page).toHaveURL(/\/accounts\/C1000130\/proposals\/130-0030-03-01$/)
  await expect(page.getByText('Proposal 130-0030-03-01 saved.')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: '130-0030-03-01' })).toBeInViewport()

  // Then its plans, then the customer's pick.
  await page
    .getByRole('complementary', { name: 'Your Build' })
    .getByRole('button', { name: 'Generate Plans' })
    .click()
  await page.getByRole('button', { name: 'Actions for Plan A' }).click()
  await page.getByRole('menuitem', { name: 'Accept Proposal' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Accept' }).click()
  await expect(page.getByRole('heading', { name: 'Accepted Plan' })).toBeVisible()
})

test('a proposal opens with its own menu and build panel', async ({ page }) => {
  await page.goto('/dashboard')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Proposals' }).click()
  await page.getByRole('table').getByRole('link').first().click()
  await expect(page).toHaveURL(/\/accounts\/C\d+\/proposals\/[\d-]+$/)
  await expect(page.getByRole('navigation', { name: 'Account' })).toHaveCount(0)
  await page
    .getByRole('navigation', { name: 'Proposal' })
    .getByRole('link', { name: 'Internal Notes' })
    .click()
  await expect(page.getByRole('region', { name: 'Internal Notes' })).toBeInViewport()
  // The build stays in view while the page scrolls.
  await expect(page.getByRole('complementary', { name: 'Your Build' })).toBeInViewport({ ratio: 1 })
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1, name: 'Proposals' })).toBeVisible()
})

test('a plan is previewed, printed on its own, and shared by email or text', async ({ page }) => {
  await page.goto('/accounts/C1000107/proposals/107-0007-01-01')
  await page.getByRole('button', { name: 'View Plan A' }).click()
  const preview = page.getByRole('dialog', { name: 'Plan A Proposal' })
  const paper = preview.getByRole('article')
  await expect(paper).toBeVisible()
  await preview.getByRole('button', { name: 'Plan B' }).click()
  await expect(page.getByRole('dialog', { name: 'Plan B Proposal' }).getByRole('article')).toBeVisible()

  // Only the paper prints: not the page behind it, nor the window's buttons.
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByRole('article')).toBeVisible()
  await expect(page.locator('#root')).toBeHidden()
  await expect(page.locator('button:visible')).toHaveCount(0)
  await page.emulateMedia({ media: 'screen' })

  await page.getByRole('button', { name: 'Share', exact: true }).click()
  const share = page.getByRole('dialog', { name: 'Share Plan B' })
  await share.getByRole('switch', { name: 'Send Text' }).click()
  await share.getByRole('button', { name: 'Send Email' }).click()
  await expect(page.getByText('Plan B shared by email.')).toBeVisible()
})

test('a shared link opens the proposal without signing in or menus', async ({ page }) => {
  await page.goto('/proposal/107-0007-01-01/A')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Savings Over 25 Years' })).toBeVisible()
  await expect(page.getByRole('navigation')).toHaveCount(0)
})

test('a saved proposal is open to change, and its design downloads', async ({ page }) => {
  await page.goto('/accounts/C1000107/proposals/107-0007-01-01')
  await page.getByRole('button', { name: 'Add Array' }).click()
  await page.getByRole('textbox', { name: /^Qty/ }).last().fill('12')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download Design' }).click()
  expect((await download).suggestedFilename()).toBe('107-0007-01-01-design.png')
  await page
    .getByRole('combobox', { name: /^Install Type/ })
    .last()
    .click()
  await page.getByRole('option', { name: 'Concrete Tile' }).click()
  await page.getByRole('button', { name: 'Save Changes' }).click()
  await expect(page.getByText('Saved. Generate the plans again for new prices.')).toBeVisible()
  await expect(page.getByRole('group', { name: 'Form actions' })).toHaveCount(0)
})

test('the menu jumps to the plans, whose names stay in view', async ({ page }) => {
  await page.goto('/accounts/C1000106/proposals/106-0006-01-01')
  const table = page.getByRole('table', { name: 'Plans' })
  await expect(table).toBeAttached()
  await page
    .getByRole('navigation', { name: 'Proposal' })
    .getByRole('link', { name: /^Plans/ })
    .click()
  await expect(page.getByRole('heading', { level: 2, name: 'Plans' })).toBeInViewport({ ratio: 1 })
  await table
    .getByRole('rowheader', { name: 'Rebate' })
    .evaluate((row) => row.scrollIntoView({ block: 'center' }))
  await expect(table.getByRole('combobox').first()).not.toBeInViewport()
  await expect(table.getByRole('columnheader', { name: 'Plan B' })).toBeInViewport({ ratio: 1 })
})

test('an order still to submit opens inside its account, with Orders selected', async ({ page }) => {
  await page.goto('/dashboard')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Orders' }).click()
  await page.getByRole('table').getByRole('link').first().click()
  await expect(page).toHaveURL(/\/accounts\/C\d+\/orders\/[\d-]+$/)
  const menu = page.getByRole('navigation', { name: 'Account' })
  await expect(menu.getByRole('link', { name: /^Orders/ })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('region', { name: 'Submit Order' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1, name: 'Orders' })).toBeVisible()
})

test('a dealer can acknowledge what an order needs and submit it', async ({ page }) => {
  await page.goto('/accounts/C1000130/proposals?site=130-0030-02')
  await page.getByRole('table', { name: 'Proposals' }).getByRole('link', { name: '130-0030-02-01' }).click()
  await expect(page.getByRole('heading', { level: 1, name: '18 panel system' })).toBeInViewport()
  // Your Build stays in sight, from the top of the page to the last step.
  const build = page.getByRole('complementary', { name: 'Your Build' })
  const submit = build.getByRole('button', { name: 'Submit Order' })
  await expect(submit).toBeInViewport({ ratio: 1 })
  // Every plan, across the page, and back.
  await page.getByRole('button', { name: 'Show All Plans' }).click()
  await expect(page.getByRole('table', { name: 'Plans' }).getByRole('columnheader')).toHaveCount(4)
  await page.getByRole('button', { name: 'Show Accepted Plan' }).click()
  await page
    .getByRole('region', { name: 'Submit Order' })
    .getByRole('button', { name: 'Cancel Proposal' })
    .scrollIntoViewIfNeeded()
  await expect(submit).toBeInViewport({ ratio: 1 })
  await submit.click()
  await page.getByRole('dialog').getByRole('button', { name: 'Acknowledge and Submit' }).click()
  await expect(page.getByText('Order submitted.')).toBeVisible()
  await expect(submit).toHaveCount(0)
})

test('a dealer can add a file, note, contact and referral to an account', async ({ page }) => {
  await page.goto('/accounts/C1000130/files')
  await page.getByRole('button', { name: 'Add File' }).click()
  let form = page.getByRole('dialog', { name: 'Add Files' })
  await form
    .locator('input[type=file]')
    .setInputFiles({ name: 'scan.pdf', mimeType: 'application/pdf', buffer: Buffer.from('sample') })
  await form.getByRole('textbox', { name: /^File name/ }).fill('October bill')
  await form.getByRole('button', { name: 'Add File' }).click()
  await expect(form).toHaveCount(0)
  await expect(page.getByRole('cell', { name: 'October bill.pdf', exact: true })).toBeVisible()

  await page
    .getByRole('navigation', { name: 'Account' })
    .getByRole('link', { name: /^Notes/ })
    .click()
  await page.getByRole('button', { name: 'Add Note' }).click()
  form = page.getByRole('dialog', { name: 'Add Note' })
  await form.getByRole('textbox', { name: /^Note/ }).fill('Call after 5')
  await form.getByRole('button', { name: 'Add Note' }).click()
  await expect(form).toHaveCount(0)
  await expect(page.getByRole('cell', { name: 'Call after 5', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add Note' })).toBeFocused()

  for (const who of ['Contact', 'Referral']) {
    await page
      .getByRole('navigation', { name: 'Account' })
      .getByRole('link', { name: new RegExp(`^${who}s`) })
      .click()
    await page.getByRole('button', { name: `Add ${who}` }).click()
    form = page.getByRole('dialog', { name: `Add ${who}` })
    await form.getByRole('textbox', { name: /^Legal Name/ }).fill(`Pat ${who}`)
    await form.getByRole('textbox', { name: /^Email/ }).fill(`pat.${who.toLowerCase()}@example.com`)
    await form.getByRole('button', { name: `Add ${who}` }).click()
    await expect(form).toHaveCount(0)
    await expect(page.getByRole('cell', { name: `Pat ${who}`, exact: true })).toBeVisible()
  }
})

test('a submitted order opens to its progress and commission, also on a phone', async ({ page }) => {
  await page.goto('/orders')
  await page.getByRole('tab', { name: /^Submitted/ }).click()
  await page.getByRole('table').getByRole('link').first().click()
  await expect(page).toHaveURL(/\/commission$/)
  await expect(page.getByRole('heading', { level: 2, name: /^Order / })).toBeVisible()
  const menu = page.getByRole('navigation', { name: 'Account' })
  await expect(menu.getByRole('link', { name: /^Orders/ })).toHaveAttribute('aria-current', 'page')
  await page.getByRole('tab', { name: 'Project Management' }).click()
  await expect(page).toHaveURL(/\/project$/)
  await page.setViewportSize({ width: 375, height: 812 })
  await page.getByRole('button', { name: 'Show All Dates' }).click()
  await expect(page.getByText('Welcome Email Sent')).toBeVisible()
  // Nothing pushes the page wider than the phone.
  expect(await page.locator('main').evaluate((main) => main.scrollWidth - main.clientWidth)).toBe(0)
  await page.getByRole('tab', { name: 'Commission' }).click()
  await expect(page.getByRole('heading', { name: 'Price breakdown' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('region', { name: 'Verification' })).toBeVisible()
  // The account's own menu still gets you out of the order.
  await menu.getByRole('link', { name: /^Files/ }).click()
  await expect(page.getByRole('table', { name: 'Files' })).toBeVisible()
})

test('a dealer can report an issue with a screenshot, and get to Support on a phone', async ({ page }) => {
  await page.goto('/orders')
  await expect(page.getByRole('table')).toBeVisible()
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Support' }).click()
  await page.getByRole('button', { name: /^Report an Issue/ }).click()
  const form = page.getByRole('dialog', { name: 'Report an Issue' })
  await form.getByLabel(/^Issue/).fill('The totals look wrong')
  await form.getByRole('button', { name: 'Take Screenshot' }).click()
  // A real picture, the size of the screen.
  const picture = form.getByRole('img', { name: /screenshot was taken/ })
  await expect(picture).toBeVisible({ timeout: 15_000 })
  expect(
    await picture.evaluate((img) => (img as unknown as { naturalWidth: number }).naturalWidth),
  ).toBeGreaterThanOrEqual(page.viewportSize()!.width)
  await expect(form.getByLabel(/^Issue/)).toHaveValue('The totals look wrong')
  await form.getByRole('button', { name: 'Send Report' }).click()
  await expect(page.getByText('Your report was sent. Thank you.')).toBeVisible()

  await page.setViewportSize({ width: 375, height: 812 })
  // The left menu is icons on a phone, with Support still at the bottom.
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Support' }).click()
  await expect(page.getByRole('dialog', { name: 'Support' })).toBeInViewport()
})

test('a dealer chats with the team while using the portal, also on a phone', async ({ page }) => {
  await page.goto('/orders')
  const menu = page.getByRole('navigation', { name: 'Main' })
  await menu.getByRole('button', { name: 'Installer Chat, 2 unread messages' }).click()
  const chat = page.getByRole('dialog', { name: 'Chat' })
  await expect(chat.getByText('Last read')).toBeInViewport()
  await expect(menu.getByRole('button', { name: 'Installer Chat', exact: true })).toBeVisible()

  // Smaller, then moved by its handle, but never off the screen.
  const tall = (await chat.boundingBox())!
  await chat.getByRole('button', { name: 'Shrink' }).click()
  const grip = (await chat.getByRole('button', { name: /^Move the chat/ }).boundingBox())!
  await page.mouse.move(grip.x + 5, grip.y + 5)
  await page.mouse.down()
  await page.mouse.move(grip.x - 200, grip.y - 100, { steps: 4 })
  await page.mouse.move(grip.x - 200, -500, { steps: 4 })
  await page.mouse.up()
  const moved = (await chat.boundingBox())!
  expect(moved.height).toBeLessThan(tall.height)
  expect(moved.x).toBeLessThan(tall.x - 150)
  expect(moved.y).toBeGreaterThanOrEqual(0)

  const message = chat.getByRole('textbox', { name: 'Message' })
  await message.fill('Is #104')
  await expect(chat.getByRole('option').first()).toBeVisible()
  await chat.getByRole('option', { name: /^Site #104/ }).click()
  await message.pressSequentially('ready?')
  await message.press('Enter')
  await expect(chat.getByText(/^Thanks, we got your message/)).toBeInViewport({ timeout: 15_000 })

  // It stays open on the page its link leads to.
  await chat
    .getByRole('log')
    .getByRole('link', { name: /^Site #104/ })
    .last()
    .click()
  await expect(page).toHaveURL(/\/accounts\/.+\/details\?site=104/)
  await expect(chat).toBeVisible()
  await chat.getByRole('button', { name: 'Close' }).click()

  // On a phone the left menu is icons, with Chat still at the top.
  await page.setViewportSize({ width: 375, height: 812 })
  await menu.getByRole('button', { name: 'Installer Chat', exact: true }).click()
  await expect(chat.getByRole('log')).toBeVisible()
  expect(await chat.boundingBox()).toEqual({ x: 0, y: 0, width: 375, height: 812 })
})

test('the account page has no chat of its own', async ({ page }) => {
  await page.goto('/accounts/C1000130/chats')
  await expect(page).toHaveURL(/\/accounts\/C1000130\/details$/)
  const menu = page.getByRole('navigation', { name: 'Account' })
  await expect(menu.getByRole('link', { name: /^Chats/ })).toHaveCount(0)
})
