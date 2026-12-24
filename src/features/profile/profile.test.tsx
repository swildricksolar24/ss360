import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '../../test/renderRoute'

const openMenu = async () => {
  const nav = await screen.findByRole('navigation', { name: 'Main' })
  await userEvent.click(within(nav).getByRole('button', { name: 'Your profile' }))
  return screen.findByRole('menu', { name: 'Your profile' })
}
const pick = async (name: string) => {
  await openMenu()
  await userEvent.click(screen.getByRole('menuitem', { name }))
}

describe('profile menu', () => {
  it('is a card in the left menu, with the same choices as the live portal', async () => {
    renderRoute('/orders')
    const card = await screen.findByRole('button', { name: 'Your profile' })
    expect(card).toHaveTextContent('Dana DealerDealer')
    const menu = await openMenu()
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((i) => i.textContent),
    ).toEqual(['Settings', 'Support', 'Software Update', 'Sign Out'])
    expect(screen.getByText('dana.dealer@example.com')).toBeInTheDocument()
  })

  it('shows who signed in, on every page, and signs out', async () => {
    const { router } = renderRoute('/login')
    await userEvent.type(screen.getByLabelText('Email'), 'pat@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'secret')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    await userEvent.click(await screen.findByRole('link', { name: 'Orders' }))
    await openMenu()
    // On the card, which has no name to show, and in its menu.
    expect(screen.getAllByText('pat@example.com')).toHaveLength(2)
    expect(screen.queryByText('Dana Dealer')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('menuitem', { name: 'Sign Out' }))
    expect(router.state.location.pathname).toBe('/login')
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

  it('sets how the left menu shows', async () => {
    renderRoute('/orders')
    await openMenu()
    expect(screen.getByRole('menuitemradio', { name: 'Always open' })).toBeChecked()
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Icons only' }))
    expect(await screen.findByRole('button', { name: 'Expand menu' })).toBeInTheDocument()
    expect(localStorage.getItem('ss360-menu')).toBe('minimized')
  })

  it('closes with Escape and returns to the button', async () => {
    renderRoute('/orders')
    await openMenu()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Your profile' })).toHaveFocus()
  })
})
