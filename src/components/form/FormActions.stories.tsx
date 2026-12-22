import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { FormActions } from './FormActions'

const meta = {
  title: 'Form/FormActions',
  component: FormActions,
  parameters: { layout: 'fullscreen' },
  args: {
    primaryLabel: 'Submit request',
    onPrimary: fn(),
    secondaryLabel: 'Save draft',
    onSecondary: fn(),
    cancelLabel: 'Cancel',
    onCancel: fn(),
    sticky: false,
  },
} satisfies Meta<typeof FormActions>

export default meta
type Story = StoryObj<typeof meta>

export const AllActions: Story = {
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Submit request' }))
    await expect(args.onPrimary).toHaveBeenCalled()
  },
}
export const PrimaryOnly: Story = { args: { secondaryLabel: undefined, cancelLabel: undefined } }
export const Phone: Story = { globals: { viewport: { value: 'mobile1' } } }
