import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Providers } from '../../app/providers'
import { FormStandardExample } from './FormStandardExample'

function renderForm(onSubmit = vi.fn()) {
  render(
    <Providers>
      <FormStandardExample onSubmit={onSubmit} />
    </Providers>,
  )
  return onSubmit
}

describe('form standard', () => {
  it('has one h1 and a heading per section', () => {
    renderForm()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    for (const name of ['Customer', 'System', 'Attachments', 'Notes']) {
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument()
    }
  })

  it('marks required fields, and leaves optional ones unmarked', () => {
    renderForm()
    expect(screen.getByRole('textbox', { name: 'First name' })).toBeRequired()
    expect(screen.getByRole('textbox', { name: 'Phone' })).not.toBeRequired()
    expect(screen.getByRole('textbox', { name: 'Notes for the designer' })).toBeInTheDocument()
    expect(screen.queryByText(/optional/i)).not.toBeInTheDocument()
  })

  it('shows errors under the fields instead of submitting', async () => {
    const onSubmit = renderForm()
    await userEvent.type(screen.getByRole('textbox', { name: 'Email' }), 'avery.quinn@')
    await userEvent.click(screen.getByRole('button', { name: 'Submit request' }))
    expect(screen.getByText('Enter a valid email, like name@company.com')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveAccessibleDescription(
      'Enter a valid email, like name@company.com',
    )
    expect(screen.getByText('Choose a proposal type')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('shows battery fields only for systems with a battery', async () => {
    renderForm()
    expect(screen.queryByRole('group', { name: 'Battery details' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('radio', { name: 'Battery only' }))
    expect(screen.getByRole('group', { name: 'Battery details' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Panel details' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('radio', { name: 'Solar only' }))
    await waitFor(() =>
      expect(screen.queryByRole('group', { name: 'Battery details' })).not.toBeInTheDocument(),
    )
    expect(screen.getByRole('group', { name: 'Panel details' })).toBeInTheDocument()
  })

  it('lists attached files and removes them', async () => {
    renderForm()
    const input = screen.getByLabelText('Files', { selector: 'input' })
    await userEvent.upload(input, new File(['x'], 'roof-photo.jpg', { type: 'image/jpeg' }))
    expect(screen.getByText('roof-photo.jpg')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Remove roof-photo.jpg' }))
    expect(screen.queryByText('roof-photo.jpg')).not.toBeInTheDocument()
  })

  it('submits once the required answers are in', async () => {
    const onSubmit = renderForm()
    await userEvent.type(screen.getByRole('textbox', { name: 'First name' }), 'Avery')
    await userEvent.type(screen.getByRole('textbox', { name: 'Last name' }), 'Quinn')
    await userEvent.type(screen.getByRole('textbox', { name: 'Email' }), 'avery@example.com')
    await userEvent.click(screen.getByRole('radio', { name: 'Solar only' }))
    await userEvent.click(screen.getByRole('button', { name: 'Submit request' }))
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ firstName: 'Avery', proposalType: 'solar' }),
    )
  })
})
