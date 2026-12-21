import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '../test/renderRoute'
import { sections } from './navigation'

describe('app routes', () => {
  it('sends / to the dashboard', () => {
    const { router } = renderRoute('/')
    expect(router.state.location.pathname).toBe('/dashboard')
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

  it('signs in from the login page to the dashboard', async () => {
    const { router } = renderRoute('/login')
    await userEvent.click(screen.getByRole('button', { name: 'Sign In' }))
    expect(router.state.location.pathname).toBe('/dashboard')
  })
})
