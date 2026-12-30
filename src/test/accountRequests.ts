import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

/** Opens the account header's More menu. */
export async function openRequests() {
  await userEvent.click(await screen.findByRole('button', { name: 'More for this account' }))
  return within(await screen.findByRole('menu', { name: 'More for this account' }))
}

/** Picks a request from the account header's More menu. */
export async function pickRequest(name: string) {
  const menu = await openRequests()
  await userEvent.click(menu.getByRole('menuitem', { name }))
}
