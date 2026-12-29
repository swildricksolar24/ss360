import type { Meta, StoryObj } from '@storybook/react-vite'
import { FieldLabel } from './FieldLabel'

/** The label text every form control uses. Required asterisks come from the control itself; optional fields aren't marked. */
const meta = {
  title: 'Form/FieldLabel',
  component: FieldLabel,
  args: { label: 'Desired offset %' },
} satisfies Meta<typeof FieldLabel>

export default meta
type Story = StoryObj<typeof meta>

export const Optional: Story = {}
export const Required: Story = { args: { required: true, label: 'First name' } }
