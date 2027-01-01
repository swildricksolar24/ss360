import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '../../test/renderRoute'
import { sampleAccounts } from '../auth/sampleAccounts'
import { signedInUser } from '../auth/signedInUser'

const openMenu = async () => {
  const menu = await screen.findByRole('navigation', { name: 'Main' })
  await userEvent.click(within(menu).getByRole('button', { name: 'Your profile' }))
  return screen.findByRole('menu', { name: 'Your profile' })
}
const pick = async (name: string) => {
  await openMenu()
  await userEvent.click(screen.getByRole('menuitem', { name }))
}

describe('profile menu', () => {
  it('is a card under the logo, with the same choices as the live portal', async () => {
    renderRoute('/orders')
    const card = within(await screen.findByRole('navigation', { name: 'Main' })).getByRole('button', {
      name: 'Your profile',
    })
    expect(card).toHaveTextContent('Dana DealerDealer')
    const menu = await openMenu()
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((i) => i.textContent),
    ).toEqual(['Support', 'Settings', 'Dark Mode', 'Software Update', 'Sign Out'])
    expect(screen.getByText('dana.dealer@example.com')).toBeInTheDocument()
    // Right after Software Update, off to start with.
    const layout = within(menu).getByRole('menuitemcheckbox', { name: 'New Layout' })
    expect(layout).not.toBeChecked()
    expect(layout.previousElementSibling).toHaveTextContent('Software Update')
  })

  it('shows who signed in, on every page, and signs out', async () => {
    const { router } = renderRoute('/login')
    await userEvent.type(screen.getByLabelText('Email'), 'pat@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'secret')
    await userEvent.click(screen.getByRole('button', { name: 'Sign In' }))
    await userEvent.click(await screen.findByRole('link', { name: 'Orders' }))
    // No name to show, so the card and the menu both show the email.
    expect(screen.getByRole('button', { name: 'Your profile' })).toHaveTextContent('pat@example.com')
    const menu = await openMenu()
    expect(menu.parentElement).toHaveTextContent('pat@example.com')
    // Not one of the sample profiles, so none of them is ticked.
    expect(screen.getByRole('menuitemradio', { name: /Dana Dealer/ })).toHaveAttribute(
      'aria-checked',
      'false',
    )
    await userEvent.click(screen.getByRole('menuitem', { name: 'Sign Out' }))
    expect(router.state.location.pathname).toBe('/login')
  })

  it('switches straight to another sample profile, as House Cue does', async () => {
    const { router } = renderRoute('/orders')
    await openMenu()
    for (const { name, role } of sampleAccounts)
      expect(screen.getByRole('menuitemradio', { name: new RegExp(name) })).toHaveTextContent(role)
    expect(screen.getByRole('menuitemradio', { name: /Dana Dealer/ })).toHaveAttribute('aria-checked', 'true')
    await userEvent.click(screen.getByRole('menuitemradio', { name: /Olive Porter/ }))
    expect(await screen.findByRole('button', { name: /Orders Pending Review/ })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/dashboard')
    expect(signedInUser().role).toBe('Order Processor Admin')
    expect(screen.getByRole('button', { name: 'Your profile' })).toHaveTextContent('Olive Porter')
  })

  it('switches between light and dark mode', async () => {
    renderRoute('/orders')
    await pick('Dark Mode')
    await waitFor(() => expect(document.documentElement).toHaveClass('dark'))
    await pick('Light Mode')
    await waitFor(() => expect(document.documentElement).not.toHaveClass('dark'))
  })

  it('opens the release notes, and returns to the button', async () => {
    renderRoute('/orders')
    await pick('Software Update')
    const notes = await screen.findByRole('dialog', { name: 'Software Updates' })
    expect(await within(notes).findByText('Updated on Dec 15, 2026')).toBeInTheDocument()
    await userEvent.click(within(notes).getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Your profile' })).toHaveFocus()
  })

  it('closes with Escape and returns to the button', async () => {
    renderRoute('/orders')
    await openMenu()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Your profile' })).toHaveFocus()
  })
})
