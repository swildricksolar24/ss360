import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, within } from 'storybook/test'
import { TextField } from './TextField'

const meta = {
  title: 'Form/TextField',
  component: TextField,
  args: { label: 'First name' },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 360 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TextField>

export default meta
type Story = StoryObj<typeof meta>

export const Required: Story = {
  args: { required: true },
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('textbox', { name: 'First name' })
    await expect(input).toBeRequired()
  },
}
export const Optional: Story = {
  args: { label: 'Company' },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole('textbox', { name: 'Company (optional)' }),
    ).toBeInTheDocument()
  },
}
export const WithHelp: Story = { args: { label: 'Desired offset %', helperText: 'Leave blank to use 100%.' } }
export const WithError: Story = {
  args: {
    label: 'Email',
    required: true,
    defaultValue: 'avery.quinn@',
    error: 'Enter a valid email, like name@company.com',
  },
}
export const Multiline: Story = { args: { label: 'Notes for the designer', multiline: true, minRows: 3 } }
export const Disabled: Story = { args: { label: 'Request ID', disabled: true, defaultValue: 'DR-0001' } }
