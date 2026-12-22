import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { sampleResetToken } from '../../mocks/data/auth'
import { server } from '../../mocks/node'
import { renderRoute } from '../../test/renderRoute'

const heading = (name: string) => screen.findByRole('heading', { level: 1, name })

describe('forgot password', () => {
  it('goes from the login form to a new password and back to sign in', async () => {
    const { router } = renderRoute('/login')
    await userEvent.type(screen.getByLabelText('Email'), 'dealer@example.com')
    await userEvent.click(screen.getByRole('link', { name: 'Forgot password?' }))

    await heading('Forgot your password?')
    expect(router.state.location.pathname).toBe('/forgotpassword')
    expect(screen.getByLabelText('Email')).toHaveValue('dealer@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Send reset link' }))

    expect(await heading('Check your email')).toHaveFocus()
    expect(screen.getByText('dealer@example.com')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Open the reset link' }))

    await heading('Set a new password')
    await userEvent.type(screen.getByLabelText('New password'), 'sample-password')
    await userEvent.type(screen.getByLabelText('Confirm new password'), 'sample-password')
    await userEvent.click(screen.getByRole('button', { name: 'Save new password' }))

    expect(await screen.findByText(/Your password is changed/)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
  })

  it('needs a valid email', async () => {
    renderRoute('/forgotpassword')
    const send = screen.getByRole('button', { name: 'Send reset link' })
    expect(send).toBeDisabled()
    await userEvent.type(screen.getByLabelText('Email'), 'dealer')
    await userEvent.click(send)
    expect(screen.getByText(/Enter a valid email/)).toBeInTheDocument()
  })

  it('sends the link again, or goes back to correct the email', async () => {
    renderRoute('/forgotpassword')
    await userEvent.type(screen.getByLabelText('Email'), 'dealer@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Send reset link' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Send it again' }))
    expect(await screen.findByText('We sent the link again.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Use a different email' }))
    expect(screen.getByLabelText('Email')).toHaveValue('dealer@example.com')
  })

  it('says so when the link could not be sent, and stays on the form', async () => {
    server.use(http.post('/api/auth/forgot-password', () => new HttpResponse(null, { status: 500 })))
    renderRoute('/forgotpassword')
    await userEvent.type(screen.getByLabelText('Email'), 'dealer@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Send reset link' }))
    expect(await screen.findByText(/Couldn't send the link/)).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveValue('dealer@example.com')
  })
})

describe('reset password', () => {
  it('checks the length, then that both passwords match', async () => {
    renderRoute(`/resetpassword?token=${sampleResetToken}`)
    const password = screen.getByLabelText('New password')
    const again = screen.getByLabelText('Confirm new password')
    const save = screen.getByRole('button', { name: 'Save new password' })
    expect(save).toBeDisabled()
    await userEvent.type(password, 'short')
    await userEvent.type(again, 'short')
    await userEvent.click(save)
    expect(screen.getByText('Use at least 8 characters')).toBeInTheDocument()
    await userEvent.type(password, '-but-longer')
    await userEvent.click(save)
    expect(screen.getByText("The passwords don't match")).toBeInTheDocument()
  })

  it('offers a new link when the link has expired or is incomplete', async () => {
    const { router } = renderRoute('/resetpassword?token=old-link')
    await userEvent.type(screen.getByLabelText('New password'), 'sample-password')
    await userEvent.type(screen.getByLabelText('Confirm new password'), 'sample-password')
    await userEvent.click(screen.getByRole('button', { name: 'Save new password' }))
    await heading('This link has expired')

    await router.navigate('/resetpassword')
    await heading('This link has expired')
    await userEvent.click(screen.getByRole('link', { name: 'Get a new link' }))
    await heading('Forgot your password?')
  })
})
