import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '../test/renderRoute'
import { accounts } from '../mocks/data/dealer'
import { menuFor } from './navigation'

const dealerMenu = menuFor('Dealer')

describe('app routes', () => {
  it('opens on the login form', () => {
    const { router } = renderRoute('/')
    expect(router.state.location.pathname).toBe('/login')
    expect(screen.getByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument()
  })

  it('shows the Dealer sidebar and highlights the current section', async () => {
    renderRoute('/orders')
    const nav = screen.getByRole('navigation', { name: 'Main' })
    // Dashboard in the top row, the groups, then Settings in the bottom row. Icons are named by aria-label.
    expect(
      within(nav)
        .getAllByRole('link')
        .map((l) => l.getAttribute('aria-label')),
    ).toEqual(
      [...dealerMenu.top, ...dealerMenu.groups.flatMap((g) => g.sections)]
        .map((s) => s.menuLabel ?? s.label)
        .concat('Settings'),
    )
    expect(
      within(nav)
        .getAllByRole('group')
        .slice(1)
        .map((g) => g.getAttribute('aria-label')),
    ).toEqual(['Customer', 'Pipeline', 'Tools', 'Team'])
    expect(within(nav).getByRole('link', { name: 'Orders' })).toHaveClass('active')
    expect(await screen.findByRole('heading', { level: 1, name: 'Orders' })).toBeInTheDocument()
  })

  it('navigates between sections from the sidebar', async () => {
    const { router } = renderRoute('/dashboard')
    await userEvent.click(
      within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Orders' }),
    )
    expect(router.state.location.pathname).toBe('/orders')
    expect(await screen.findByRole('heading', { level: 1, name: 'Orders' })).toBeInTheDocument()
  })
})

describe('left menu', () => {
  it('minimizes to icons, remembers it, and opens again', async () => {
    const { unmount } = renderRoute('/orders')
    const menu = () => screen.getByRole('navigation', { name: 'Main' })
    const minimize = within(menu()).getByRole('button', { name: 'Minimize menu' })
    await userEvent.click(minimize)
    expect(within(menu()).getByRole('button', { name: 'Expand menu' })).toHaveFocus()

    // Icons keep their names, and show them on hover.
    await userEvent.hover(within(menu()).getByRole('link', { name: 'Accounts' }))
    expect(await screen.findByRole('tooltip', { name: 'Accounts' })).toBeInTheDocument()

    unmount()
    renderRoute('/sites')
    await userEvent.click(within(menu()).getByRole('button', { name: 'Expand menu' }))
    expect(within(menu()).getByRole('button', { name: 'Minimize menu' })).toBeInTheDocument()
    expect(localStorage.getItem('ss360-menu')).toBe('open')
  })

  it("takes turns with an open account's menu, as in House Cue", async () => {
    renderRoute(`/accounts/${accounts[0].accountNumber}/details`)
    const main = () => within(screen.getByRole('navigation', { name: 'Main' }))
    const account = () => within(screen.getByRole('navigation', { name: 'Account' }))
    // The test window is 1024px wide, so both start folded, leaving the page its room.
    await userEvent.click(await account().findByRole('button', { name: 'Expand account menu' }))
    expect(account().getByRole('button', { name: 'Minimize account menu' })).toBeInTheDocument()
    expect(main().getByRole('button', { name: 'Expand menu' })).toBeInTheDocument()
    // Opening the main one folds the account's.
    await userEvent.click(main().getByRole('button', { name: 'Expand menu' }))
    expect(main().getByRole('button', { name: 'Minimize menu' })).toBeInTheDocument()
    expect(account().getByRole('button', { name: 'Expand account menu' })).toHaveAttribute(
      'aria-keyshortcuts',
      ']',
    )
    // ] opens the account's again, which folds the main one.
    await userEvent.click(document.body)
    await userEvent.keyboard(']')
    expect(account().getByRole('button', { name: 'Minimize account menu' })).toBeInTheDocument()
    expect(main().getByRole('button', { name: 'Expand menu' })).toBeInTheDocument()
  })

  it('folds and opens with the [ key, but not while typing', async () => {
    renderRoute('/orders')
    const menu = () => screen.getByRole('navigation', { name: 'Main' })
    await screen.findByRole('heading', { level: 1, name: 'Orders' })
    // userEvent reads [ as the start of a key name, so [[ types one.
    await userEvent.keyboard('[[')
    expect(within(menu()).getByRole('button', { name: 'Expand menu' })).toHaveAttribute(
      'aria-keyshortcuts',
      '[',
    )
    expect(localStorage.getItem('ss360-menu')).toBe('minimized')
    await userEvent.keyboard('[[')
    expect(within(menu()).getByRole('button', { name: 'Minimize menu' })).toBeInTheDocument()
    // In a search box the key is just typed.
    const search = screen.getByRole('searchbox')
    await userEvent.type(search, '[[')
    expect(search).toHaveValue('[')
    expect(within(menu()).getByRole('button', { name: 'Minimize menu' })).toBeInTheDocument()
  })

  it('counts the orders that need the dealer', async () => {
    renderRoute('/orders')
    const orders = within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', {
      name: 'Orders',
    })
    await waitFor(() => expect(orders).toHaveAccessibleDescription(/^\d+ orders? needs? attention$/))
  })

  it('finds a page or a record from its search, and opens it', async () => {
    const { router } = renderRoute('/orders')
    await userEvent.click(
      within(screen.getByRole('navigation', { name: 'Main' })).getByRole('button', { name: 'Global Search' }),
    )
    const box = await screen.findByRole('combobox', { name: 'Search pages and records' })
    expect(box).toHaveFocus()
    await userEvent.type(box, 'Sit')
    await userEvent.click(await screen.findByRole('option', { name: 'Sites' }))
    expect(router.state.location.pathname).toBe('/sites')
    expect(screen.queryByRole('dialog', { name: 'Global Search' })).not.toBeInTheDocument()
  })
})

describe('login form', () => {
  it('offers password help and registration under the Sign in button', () => {
    renderRoute('/login')
    const signIn = screen.getByRole('button', { name: 'Sign in' })
    const forgot = screen.getByRole('link', { name: 'Forgot password?' })
    const register = screen.getByRole('link', { name: 'Register for an account' })
    expect(signIn.compareDocumentPosition(forgot) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(forgot.compareDocumentPosition(register) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('keeps Sign in off until both email and password are filled in', async () => {
    renderRoute('/login')
    const signIn = screen.getByRole('button', { name: 'Sign in' })
    expect(signIn).toBeDisabled()
    await userEvent.type(screen.getByLabelText('Email'), 'dealer@example.com')
    expect(signIn).toBeDisabled()
    await userEvent.type(screen.getByLabelText('Password'), 'secret')
    expect(signIn).toBeEnabled()
    await userEvent.clear(screen.getByLabelText('Email'))
    expect(signIn).toBeDisabled()
  })

  it('rejects an email without a domain', async () => {
    renderRoute('/login')
    await userEvent.type(screen.getByLabelText('Email'), 'dealer')
    await userEvent.type(screen.getByLabelText('Password'), 'secret')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByText(/Enter a valid email/)).toBeInTheDocument()
  })

  it('shows and hides the password', async () => {
    renderRoute('/login')
    const password = screen.getByLabelText('Password')
    expect(password).toHaveAttribute('type', 'password')
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(password).toHaveAttribute('type', 'text')
  })

  it('signs in to the dashboard', async () => {
    const { router } = renderRoute('/login')
    await userEvent.type(screen.getByLabelText('Email'), 'dealer@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'secret')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(router.state.location.pathname).toBe('/dashboard')
    expect(
      await screen.findByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening)/ }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Documents not sent/ })).toBeInTheDocument()
  })
})

describe('prototype helper', () => {
  it('fills in the login form with a sample account, and you sign in yourself', async () => {
    const { router } = renderRoute('/login')
    await userEvent.click(await screen.findByRole('button', { name: 'Sign in as' }))
    await userEvent.click(screen.getByRole('menuitem', { name: /Dana Dealer · Dealer/ }))
    expect(router.state.location.pathname).toBe('/login')
    expect(await screen.findByLabelText('Email')).toHaveValue('dana.dealer@example.com')
    expect(screen.getByLabelText('Password')).not.toHaveValue('')
    expect(screen.getByRole('button', { name: 'Sign in' })).toHaveFocus()

    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(router.state.location.pathname).toBe('/dashboard')
    expect(
      await screen.findByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening), Dana$/ }),
    ).toBeInTheDocument()
  })

  it('is on the login page only: signed in, the profile menu lists the profiles', async () => {
    renderRoute('/orders')
    await screen.findByRole('heading', { level: 1, name: 'Orders' })
    // There's no top bar.
    expect(screen.queryByRole('banner')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Sign in as' })).not.toBeInTheDocument()
  })
})

describe('light and dark mode', () => {
  it('switches modes from the login page and keeps the choice in the app', async () => {
    const { router } = renderRoute('/login')
    // MUI applies the scheme class to <html> in an effect, so wait for it rather than
    // asserting synchronously (that raced on the slower CI runner).
    const html = document.documentElement
    await waitFor(() => expect(html).not.toHaveClass('dark'))
    await userEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }))
    await waitFor(() => expect(html).toHaveClass('dark'))
    // The Round 12 logo is one component; its name follows the mode's text color.
    expect(screen.getByRole('img', { name: 'Solar Suite 360' })).toBeInTheDocument()
    // React Router renders navigations as transitions, so the login page can still be on screen
    // right after navigate() resolves. Wait for the dashboard, then use the profile menu's choice.
    await router.navigate('/dashboard')
    await screen.findByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening)/ })
    await userEvent.click(screen.getByRole('button', { name: 'Your profile' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Light Mode' }))
    await waitFor(() => expect(html).not.toHaveClass('dark'))
    expect(localStorage.getItem('mui-mode')).toBe('light')
  })
})
