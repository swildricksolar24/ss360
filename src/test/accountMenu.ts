import { screen, within } from '@testing-library/react'

/** A link in the open account's own menu, by the start of its name, e.g. "Notes" for "Notes (2)". */
export const accountLink = (name: string | RegExp) =>
  within(screen.getByRole('navigation', { name: 'Account' })).getByRole('link', {
    name: typeof name === 'string' ? new RegExp(`^${name}`) : name,
  })
