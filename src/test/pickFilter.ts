import { expect } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

/**
 * Clicks a chip in the Filter box over a table, e.g. "Inactive", then closes it. A picked chip is let go.
 * `scope` is the part of the page holding the table, when the page has several.
 */
export async function pickFilter(chip: string, scope: HTMLElement = document.body) {
  await userEvent.click(await within(scope).findByRole('button', { name: /^Filter/ }))
  const box = await screen.findByRole('dialog', { name: /^Filter / })
  // Each chip ends with how many rows it would show.
  await userEvent.click(within(box).getByRole('button', { name: new RegExp(`^${chip} \\d+$`) }))
  await userEvent.click(within(box).getByRole('button', { name: 'Done' }))
  await waitFor(() => expect(screen.queryByRole('dialog', { name: /^Filter / })).not.toBeInTheDocument())
}
