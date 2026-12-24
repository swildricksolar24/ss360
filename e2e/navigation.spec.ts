import { readFileSync } from 'node:fs'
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

test('opens an account from the list and moves around with its own menu', async ({ page }) => {
  await page.goto('/accounts')
  const table = page.getByRole('table', { name: 'Accounts' })
  await table.getByRole('link').first().click()
  await expect(page).toHaveURL(/\/accounts\/C\d+\/details$/)
  const menu = page.getByRole('navigation', { name: 'Account' })
  await menu.getByRole('link', { name: /^Proposals/ }).click()
  await expect(page).toHaveURL(/\/proposals$/)
  await expect(page.getByRole('table', { name: 'Proposals' })).toBeInViewport()
  await menu.getByRole('link', { name: /^Files/ }).click()
  await expect(page.getByRole('table', { name: 'Files' })).toBeInViewport()
  await page.reload()
  await expect(page.getByRole('table', { name: 'Files' })).toBeInViewport()
  await page.goBack()
  await expect(page).toHaveURL(/\/proposals$/)
  await expect(page.getByRole('table', { name: 'Proposals' })).toBeVisible()
  // By keyboard: Tab moves down the menu, Enter opens an item.
  await menu.getByRole('link', { name: /^Proposals/ }).focus()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  // The list, or the order itself when there is only one.
  await expect(page).toHaveURL(/\/orders(\/|$)/)
  await page.getByRole('button', { name: 'STF Credit Check' }).click()
  await expect(page.getByText(/"STF Credit Check" is being rebuilt/)).toBeVisible()
})

test('checked accounts can be deactivated, activated, transferred and downloaded', async ({ page }) => {
  await page.goto('/accounts')
  const table = page.getByRole('table', { name: 'Accounts' })
  const search = page.getByRole('searchbox', { name: 'Search accounts' })
  const row = table.getByRole('row').nth(1)
  const act = async (name: string) => {
    await page.getByRole('button', { name: /^Actions/ }).click()
    await page.getByRole('menuitem', { name, exact: true }).click()
  }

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

  const expected = ['Account #', 'Name', 'Account Rep', 'Status', 'Source', 'Sites', 'Last Modified']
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
  await expect(page.getByRole('heading', { name: 'The order needs changes' })).toBeVisible()

  const address = page.getByRole('combobox', { name: /^Property address/ })
  await address.click()
  await page.getByRole('option', { name: /6042 Agave Trl/ }).click()
  await expect(page.getByRole('heading', { name: 'Send the documents' })).toBeVisible()
  await page.reload()
  await expect(address).toContainText('6042 Agave Trl')
  await expect(page.getByRole('heading', { name: 'Send the documents' })).toBeVisible()
})

test('an account has its own menu, and only one of the two menus is open', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/accounts/C1000130/details')
  const main = page.getByRole('navigation', { name: 'Main' })
  const menu = page.getByRole('navigation', { name: 'Account' })
  const width = (nav: typeof main) => () => nav.evaluate((el) => el.getBoundingClientRect().width)
  await expect(menu.getByRole('link', { name: 'Orders (1), needs changes' })).toBeVisible()
  await expect.poll(width(main)).toBe(72)
  await expect.poll(width(menu)).toBe(224)

  // Opening one makes the other icons, by button or by key.
  await main.getByRole('button', { name: 'Expand menu' }).click()
  await expect.poll(width(main)).toBe(216)
  await expect.poll(width(menu)).toBe(64)
  await page.keyboard.press(']')
  await expect.poll(width(main)).toBe(72)
  await expect.poll(width(menu)).toBe(224)
  await page.keyboard.press(']')
  await expect.poll(width(menu)).toBe(64)

  // As icons, each shows its name on focus.
  await menu.getByRole('link', { name: /^Files/ }).focus()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('tooltip', { name: /^Notes/ })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/notes/)

  // The keys are left alone while typing.
  await page.getByRole('searchbox').first().fill('')
  await page.getByRole('searchbox').first().press(']')
  await expect.poll(width(menu)).toBe(64)

  // Other pages don't have it.
  await main.getByRole('link', { name: 'Accounts', exact: true }).click()
  await expect(menu).toHaveCount(0)
  await expect.poll(width(main)).toBe(216)
})

test('smaller laptops start with both menus as icons', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.goto('/accounts/C1000130/details')
  const menu = page.getByRole('navigation', { name: 'Account' })
  await expect(menu.getByRole('button', { name: 'Expand account menu' })).toBeVisible()
  await expect(page.getByRole('combobox', { name: /^Property address/ })).toBeVisible()
  expect(await page.locator('main').evaluate((main) => main.scrollWidth - main.clientWidth)).toBe(0)
})

test('the left menu can open over the page on hover', async ({ page }) => {
  await page.goto('/orders')
  const main = page.getByRole('navigation', { name: 'Main' })
  await main.getByRole('button', { name: 'Your profile' }).click()
  await page.getByRole('menuitemradio', { name: 'Open on hover' }).click()
  await page.mouse.move(900, 400)
  const width = () => main.evaluate((el) => el.getBoundingClientRect().width)
  const left = () => page.locator('main').evaluate((el) => el.getBoundingClientRect().x)
  await expect.poll(width).toBe(72)
  await expect.poll(left).toBe(72)
  await page.mouse.move(30, 400)
  await expect.poll(width).toBe(216)
  // The page stays where it is.
  expect(await left()).toBe(72)
  await page.mouse.move(900, 400)
  await expect.poll(width).toBe(72)
})

test('the menu search opens a customer, also by keyboard', async ({ page }) => {
  await page.goto('/dashboard')
  const main = page.getByRole('navigation', { name: 'Main' })
  await main.getByRole('button', { name: 'Search' }).click()
  const box = page.getByRole('combobox', { name: /^Search pages/ })
  await expect(box).toBeFocused()
  await box.fill('zzzz')
  await expect(page.getByText('No matches')).toBeVisible()
  await box.fill('marlow')
  await expect(page.getByRole('option', { name: /^Marlow Finch/ }).first()).toBeVisible()
  await box.press('Enter')
  await expect(page).toHaveURL(/\/accounts\/C1000130\/details$/)
  await expect(page.getByRole('dialog', { name: 'Search' })).toHaveCount(0)
})

test('Go back returns to the page before, or up a level', async ({ page }) => {
  await page.goto('/accounts/C1000130/files')
  await page.getByRole('button', { name: 'Go back' }).click()
  await expect(page).toHaveURL(/\/accounts$/)
  await expect(page.getByRole('button', { name: 'Go back' })).toHaveCount(0)
  await page.goto('/orders')
  await page.getByRole('table').getByRole('link').first().click()
  await expect(page).toHaveURL(/\/accounts\//)
  await page.getByRole('button', { name: 'Go back' }).click()
  await expect(page).toHaveURL(/\/orders$/)
})

test('phones have every menu, with names, behind one button', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/accounts/C1000130/details')
  await expect(page.getByRole('heading', { level: 1, name: 'Marlow Finch' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Add Proposal' })).toBeVisible()
  expect(await page.locator('main').evaluate((main) => main.scrollWidth - main.clientWidth)).toBe(0)
  const open = page.getByRole('button', { name: 'Open menu' })
  await open.click()
  const menu = page.getByRole('dialog', { name: 'Menu' })
  await expect(menu.getByText('Marlow Finch')).toBeInViewport()
  await menu.getByRole('link', { name: /^Files/ }).click()
  await expect(menu).toHaveCount(0)
  await expect(page).toHaveURL(/\/files/)
  await open.click()
  await menu.getByRole('link', { name: 'Reports', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Reports' })).toBeVisible()
  await open.click()
  await page.keyboard.press('Escape')
  await expect(open).toBeFocused()
})

test('a link to one tab of an account lands on it on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/accounts/C1000115/orders')
  await expect(page.getByRole('heading', { level: 1 })).toBeAttached()
  await page.waitForLoadState('networkidle')
  await expect(page.getByRole('table', { name: 'Orders' })).toBeInViewport()
  await page.getByRole('button', { name: 'Open menu' }).click()
  const open = page.getByRole('navigation', { name: 'Account' }).getByRole('link', { name: /^Orders/ })
  await expect(open).toHaveAttribute('aria-current', 'page')
  await expect(open).toBeInViewport()
})

test('a dealer can send a design request from an account', async ({ page }) => {
  await page.goto('/accounts/C1000130/details')
  await page.getByRole('button', { name: 'Design Request' }).click()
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
  await page.getByRole('button', { name: 'Survey Request' }).click()
  const form = page.getByRole('dialog', { name: 'Site Survey Request' })
  await form.getByRole('textbox', { name: /^Note/ }).fill('Call before visiting')
  await form.getByRole('button', { name: 'Submit Request' }).click()
  await expect(form).toHaveCount(0)
  await expect(page.getByText('Site survey request sent for 3318 Cholla St.')).toBeAttached()
})

test('a dealer can add a site to an account', async ({ page }) => {
  await page.goto('/accounts/C1000130/details')
  await page.getByRole('button', { name: 'Add Site' }).click()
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
  await page.getByRole('combobox', { name: /^Property address/ }).click()
  await expect(page.getByRole('option')).toHaveCount(4)
})

test("a dealer can edit a site's project details", async ({ page }) => {
  await page.goto('/accounts/C1000130/details?site=130-0030-02')
  await page.getByRole('link', { name: 'Edit details' }).click()
  await expect(page.getByRole('textbox', { name: /^Site Name/ })).toBeFocused()
  // Clear of the Save bar.
  const first = (await page.getByRole('textbox', { name: /^Site Name/ }).boundingBox())!
  const bar = (await page.getByRole('group', { name: 'Form actions' }).boundingBox())!
  expect(first.y + first.height).toBeLessThan(bar.y)
  await expect(page.getByRole('heading', { level: 1, name: 'Marlow Finch' })).toBeAttached()
  await page.getByRole('textbox', { name: /^Address/ }).fill('77 Copper Ridge Ave')
  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('button', { name: 'Keep editing' }).click()
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page).toHaveURL(/\/accounts\/C1000130\/details\?site=130-0030-02$/)
  await expect(page.getByText('Project details saved.')).toBeVisible()
  await expect(page.getByRole('region', { name: /^Site/ })).toContainText('77 Copper Ridge Ave')
  await expect(page.getByRole('link', { name: 'Edit details' })).toBeInViewport()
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

test('the profile menu is a card in the left menu, shows who is signed in, and signs out', async ({
  page,
}) => {
  await page.goto('/orders')
  const profile = page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Your profile' })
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
  await page.getByRole('navigation', { name: 'Settings' }).getByRole('link', { name: 'System' }).click()
  // Asks first, because the name isn't saved yet.
  await page.getByRole('dialog').getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page).toHaveURL(/\/settings\/system$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeInViewport()
  await page.getByRole('navigation', { name: 'Settings' }).getByRole('link', { name: 'Proposals' }).click()
  await page.getByRole('radio', { name: 'Template 2' }).check()
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText('Settings saved.')).toBeVisible()
  await profile.click()
  await expect(page.getByText('Robin Sample')).toBeVisible()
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
  await edit.getByRole('button', { name: 'Save changes' }).click()
  await expect(edit).toHaveCount(0)
  const row = page.getByRole('button', { name: 'Pat Changed', exact: true })
  await expect(row).toBeVisible()
  await expect(row).toBeFocused()
})

test('a dealer can add an account and its first site', async ({ page }) => {
  await page.goto('/dashboard')
  await page.getByRole('button', { name: 'Add Account' }).click()
  const form = page.getByRole('dialog', { name: 'Add New Account' })
  await form.getByRole('textbox', { name: /^Legal Name/ }).fill('Pat Sample')
  await form.getByRole('textbox', { name: /^Email/ }).fill('pat.sample@example.com')
  await form.getByRole('textbox', { name: /^Phone/ }).fill('480-555-0199')
  await expect(form.getByRole('checkbox', { name: 'SMS Opt-In' })).toBeChecked()
  await form.getByRole('button', { name: 'Add Site', exact: true }).click()

  const site = page.getByRole('dialog', { name: 'Add New Site' })
  await site.getByRole('textbox', { name: /^Address/ }).fill('410 Palo Verde Ln')
  await site.getByRole('textbox', { name: /^City/ }).fill('Tempe')
  await site.getByRole('combobox', { name: /^State/ }).click()
  await page.getByRole('option', { name: 'Arizona' }).click()
  await site.getByRole('textbox', { name: /^Zip/ }).fill('85282')
  await site.getByRole('combobox', { name: /^Rate Plan/ }).click()
  await page.getByRole('option', { name: 'Basic (sample)' }).click()
  await site.getByRole('button', { name: 'Add Site' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Pat Sample' })).toBeVisible()
  await expect(page.getByText('Pat Sample was added, with a site.')).toBeAttached()
  await expect(page.getByText('pat.sample@example.com · (480) 555-0199')).toBeVisible()
  await expect(page.getByRole('region', { name: /^Site/ }).getByText('410 Palo Verde Ln')).toBeAttached()
})

test('a dealer can add a proposal', async ({ page }) => {
  await page.goto('/accounts/C1000130/details?site=130-0030-03')
  await page.getByRole('link', { name: 'Add Proposal' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Add Proposal' })).toBeInViewport()
  await page.getByRole('button', { name: 'Add Array' }).click()
  await page.getByRole('textbox', { name: /^Qty/ }).fill('20')
  await page.getByRole('combobox', { name: /^Install Type/ }).click()
  await page.getByRole('option', { name: 'Concrete Tile' }).click()
  // The totals stay in view while the form scrolls.
  await page.getByRole('button', { name: 'Add or change: Battery' }).click()
  const catalog = page.getByRole('dialog', { name: 'Battery' })
  await catalog.getByRole('checkbox', { name: 'Home battery, 10 kWh (sample)' }).check()
  await catalog.getByRole('button', { name: 'Save' }).click()
  await expect(catalog).toHaveCount(0)
  await expect(page.getByText('8.2 kW', { exact: true })).toBeInViewport()
  await page.getByRole('button', { name: 'Save proposal' }).click()
  await expect(page).toHaveURL(/\/accounts\/C1000130\/proposals\/130-0030-03-01$/)
  await expect(page.getByText('Proposal 130-0030-03-01 saved.')).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: '20 panel system' })).toBeInViewport()

  // Inside the account: plans, then the customer's pick.
  await page
    .getByRole('region', { name: 'Next step' })
    .getByRole('button', { name: 'Generate Plans' })
    .click()
  await page.getByRole('button', { name: 'Actions for Plan A' }).click()
  await page.getByRole('menuitem', { name: 'Accept Proposal' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Accept' }).click()
  await expect(page.getByRole('heading', { name: 'Send the documents' })).toBeVisible()
})

test('a proposal opens inside its account, with Proposals selected', async ({ page }) => {
  await page.goto('/dashboard')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Proposals' }).click()
  await page.getByRole('table').getByRole('link').first().click()
  await expect(page).toHaveURL(/\/accounts\/C\d+\/proposals\/[\d-]+$/)
  const menu = page.getByRole('navigation', { name: 'Account' })
  await expect(menu.getByRole('link', { name: /^Proposals/ })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('region', { name: 'Next step' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1, name: 'Proposals' })).toBeVisible()
})

test('the next step jumps to the plans, below the top bar', async ({ page }) => {
  await page.goto('/accounts/C1000106/proposals/106-0006-01-01')
  await page.getByRole('button', { name: 'See the plans' }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'Plans' })).toBeInViewport()
  await expect(page.getByRole('button', { name: 'Sign in as' })).toBeInViewport({ ratio: 1 })
})

test('an order still to submit opens inside its account, with Orders selected', async ({ page }) => {
  await page.goto('/dashboard')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Orders' }).click()
  await page.getByRole('table').getByRole('link').first().click()
  await expect(page).toHaveURL(/\/accounts\/C\d+\/orders\/[\d-]+$/)
  const menu = page.getByRole('navigation', { name: 'Account' })
  await expect(menu.getByRole('link', { name: /^Orders/ })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('region', { name: 'Documents and order' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1, name: 'Orders' })).toBeVisible()
})

test('a dealer can finish the checklist and submit an order', async ({ page }) => {
  await page.goto('/accounts/C1000130/proposals?site=130-0030-02')
  await page.getByRole('link', { name: '130-0030-02-01' }).click()
  await expect(page.getByRole('heading', { level: 2, name: '18 panel system' })).toBeInViewport()
  // The footer stays in sight, from the top of the page to the checklist.
  const footer = page.getByRole('group', { name: 'Proposal actions' })
  const submit = footer.getByRole('button', { name: 'Submit Order' })
  await expect(submit).toBeInViewport({ ratio: 1 })
  await expect(submit).toBeDisabled()
  const answers = page.getByRole('radio', { name: 'Yes' })
  await expect(answers).toHaveCount(7)
  for (const yes of await answers.all()) await yes.check()
  await expect(submit).toBeInViewport({ ratio: 1 })
  await footer.getByRole('button', { name: 'Save Checklist' }).click()
  await submit.click()
  await page.getByRole('dialog').getByRole('button', { name: 'Submit Order' }).click()
  await expect(page.getByText('Order submitted.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Nothing for you right now' })).toBeAttached()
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
  await page.getByRole('button', { name: 'Show all dates' }).click()
  await expect(page.getByText('Welcome Email Sent')).toBeVisible()
  // Nothing pushes the page wider than the phone.
  expect(await page.locator('main').evaluate((main) => main.scrollWidth - main.clientWidth)).toBe(0)
  await page.getByRole('tab', { name: 'Commission' }).click()
  await expect(page.getByRole('heading', { name: 'Price breakdown' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('region', { name: 'Verification' })).toBeVisible()
  // The account's own menu still gets you out of the order.
  await page.getByRole('button', { name: 'Open menu' }).click()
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
  await expect(page.getByRole('banner').getByRole('button', { name: 'Support' })).toBeHidden()
  await page.getByRole('button', { name: 'Your profile' }).click()
  await page.getByRole('menuitem', { name: 'Support' }).click()
  await expect(page.getByRole('dialog', { name: 'Support' })).toBeInViewport()
})

test('a dealer chats with the team while using the portal, also on a phone', async ({ page }) => {
  await page.goto('/orders')
  const header = page.getByRole('banner')
  const nav = page.getByRole('navigation', { name: 'Main' })
  await nav.getByRole('button', { name: 'Chat, 2 unread messages' }).click()
  const chat = page.getByRole('dialog', { name: 'Chat' })
  await expect(chat.getByText('Last read')).toBeInViewport()
  await expect(nav.getByRole('button', { name: 'Chat', exact: true })).toBeVisible()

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
  expect(moved.y).toBeGreaterThanOrEqual((await header.boundingBox())!.height - 6)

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

  await page.setViewportSize({ width: 375, height: 812 })
  await page.getByRole('button', { name: 'Your profile' }).click()
  await page.getByRole('menuitem', { name: 'Chat' }).click()
  await expect(chat.getByRole('log')).toBeVisible()
  expect(await chat.boundingBox()).toEqual({ x: 0, y: 0, width: 375, height: 812 })
})

test("a site's own chat is in the account menu, also on a phone", async ({ page }) => {
  await page.goto('/accounts/C1000130/details')
  const menu = page.getByRole('navigation', { name: 'Account' })
  await menu.getByRole('link', { name: 'Chats (1), unread message' }).click()
  const chat = page.getByRole('region', { name: 'Chat' })
  const message = chat.getByRole('textbox', { name: 'Message' })
  await expect(chat.getByText('Last read')).toBeInViewport()
  await expect(message).toBeInViewport()
  await message.fill('I will look at it now.')
  await message.press('Enter')
  await expect(chat.getByText(/^Thanks, we got your message/)).toBeInViewport({ timeout: 15_000 })
  await expect(menu.getByRole('link', { name: 'Chats', exact: true })).toBeVisible()

  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/accounts/C1000130/chats')
  await expect(message).toBeInViewport()
  const main = page.getByRole('main')
  expect(await main.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
  expect((await chat.getByRole('searchbox').boundingBox())!.width).toBeGreaterThan(150)
})
