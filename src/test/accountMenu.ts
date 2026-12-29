import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

const accountMenu = () => screen.getByRole('navigation', { name: 'Account' })

/** A link in the open account's own menu, by the start of its name, e.g. "Notes" for "Notes (2)". */
export const accountLink = (name: string | RegExp) =>
  within(accountMenu()).getByRole('link', {
    name: typeof name === 'string' ? new RegExp(`^${name}`) : name,
  })

/** The site on screen, at the top of the account menu's Site part. */
export const siteSwitch = () => within(accountMenu()).getByRole('button', { name: /^Site: / })

/** Opens the site switch and gives its sites, See All Sites and Add Site. */
export async function openSiteSwitch() {
  await userEvent.click(siteSwitch())
  return within(await screen.findByRole('menu', { name: 'Sites' })).getAllByRole('menuitem')
}

/** Switches to another of the account's sites from the account menu. */
export async function pickSite(name: RegExp) {
  await userEvent.click(siteSwitch())
  await userEvent.click(await screen.findByRole('menuitem', { name }))
}
