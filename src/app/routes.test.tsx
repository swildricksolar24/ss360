import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '../test/renderRoute'
import { sections } from './navigation'

describe('app routes', () => {
  it('opens on the login form', () => {
    const { router } = renderRoute('/')
    expect(router.state.location.pathname).toBe('/login')
    expect(screen.getByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument()
  })

  it('shows every section in the sidebar and highlights the current one', () => {
    renderRoute('/requests')
    const nav = screen.getByRole('navigation', { name: 'Main' })
    for (const s of sections) expect(nav).toHaveTextContent(s.label)
    expect(screen.getByRole('link', { name: 'Requests' })).toHaveClass('active')
    expect(screen.getByRole('heading', { level: 1, name: 'Requests' })).toBeInTheDocument()
  })

  it('navigates between sections from the sidebar', async () => {
    const { router } = renderRoute('/dashboard')
    await userEvent.click(screen.getByRole('link', { name: 'Orders' }))
    expect(router.state.location.pathname).toBe('/orders')
    expect(screen.getByRole('heading', { level: 1, name: 'Orders' })).toBeInTheDocument()
  })
})

describe('login form', () => {
  it('asks for an email and password before signing in', async () => {
    const { router } = renderRoute('/login')
    await userEvent.click(screen.getByRole('button', { name: 'Sign In' }))
    expect(screen.getByText('Enter your email')).toBeInTheDocument()
    expect(screen.getByText('Enter your password')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
  })

  it('rejects an email without a domain', async () => {
    renderRoute('/login')
    await userEvent.type(screen.getByLabelText('Email'), 'dealer')
    await userEvent.type(screen.getByLabelText('Password'), 'secret')
    await userEvent.click(screen.getByRole('button', { name: 'Sign In' }))
    expect(screen.getByText(/Enter a valid email/)).toBeInTheDocument()
  })

  it('shows and hides the password', async () => {
    renderRoute('/login')
    const password = screen.getByLabelText('Password')
    expect(password).toHaveAttribute('type', 'password')
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(password).toHaveAttribute('type', 'text')
  })

  it('signs in to the dashboard, which shows the logo and the email', async () => {
    const { router } = renderRoute('/login')
    await userEvent.type(screen.getByLabelText('Email'), 'dealer@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'secret')
    await userEvent.click(screen.getByRole('button', { name: 'Sign In' }))
    expect(router.state.location.pathname).toBe('/dashboard')
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
    expect(screen.getAllByRole('img', { name: 'Solar Suite 360' }).length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText(/Signed in as dealer@example\.com/)).toBeInTheDocument()
  })
})

describe('prototype helper', () => {
  it('signs in with one click as a sample account', async () => {
    const { router } = renderRoute('/login')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in as' }))
    await userEvent.click(screen.getByRole('menuitem', { name: /Riley Rep · Account Rep/ }))
    expect(router.state.location.pathname).toBe('/dashboard')
    expect(screen.getByText('Welcome back, Riley')).toBeInTheDocument()
    expect(screen.getByText(/Signed in as rep@example\.com \(Account Rep\)/)).toBeInTheDocument()
  })

  it('shows on every page and can go back to login', async () => {
    const { router } = renderRoute('/orders')
    expect(screen.getByRole('complementary', { name: 'Prototype helper' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Sign in as' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Back to login' }))
    expect(router.state.location.pathname).toBe('/login')
    expect(screen.getByRole('complementary', { name: 'Prototype helper' })).toBeInTheDocument()
  })

  it('moves when dragged by its grip, and remembers where it was left', () => {
    renderRoute('/login')
    const panel = screen.getByRole('complementary', { name: 'Prototype helper' })
    const grip = screen.getByRole('button', { name: /Move helper/ })
    const start = { left: panel.style.left, top: panel.style.top }
    fireEvent.pointerDown(grip, { button: 0, pointerId: 1, clientX: 30, clientY: 100 })
    fireEvent.pointerMove(grip, { pointerId: 1, clientX: 230, clientY: 300 })
    fireEvent.pointerUp(grip, { pointerId: 1, clientX: 230, clientY: 300 })
    expect(panel.style.left).not.toBe(start.left)
    expect(panel.style.top).not.toBe(start.top)
    expect(JSON.parse(localStorage.getItem('ss360.helperPanel.position') ?? '{}')).toEqual({
      x: parseFloat(panel.style.left),
      y: parseFloat(panel.style.top),
    })
  })

  it('moves with the arrow keys', async () => {
    renderRoute('/login')
    const panel = screen.getByRole('complementary', { name: 'Prototype helper' })
    const before = parseFloat(panel.style.left)
    expect(before).toBeGreaterThan(0)
    screen.getByRole('button', { name: /Move helper/ }).focus()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}')
    expect(parseFloat(panel.style.left)).toBe(before + 32)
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
    expect(screen.getByRole('img', { name: 'Solar Suite 360' })).toHaveAttribute(
      'src',
      expect.stringContaining('white'),
    )
    // React Router renders navigations as transitions, so the login page can still be on screen
    // right after navigate() resolves. Wait for the dashboard, then use the top bar's switch.
    await router.navigate('/dashboard')
    await screen.findByRole('heading', { level: 1, name: 'Dashboard' })
    const topBar = screen.getByRole('banner')
    await userEvent.click(within(topBar).getByRole('button', { name: 'Switch to light mode' }))
    await waitFor(() => expect(html).not.toHaveClass('dark'))
    expect(localStorage.getItem('mui-mode')).toBe('light')
  })
})
