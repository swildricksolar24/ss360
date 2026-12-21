import type { Meta, StoryObj } from '@storybook/react-vite'
import { FieldGrid } from './FieldGrid'
import { TextField } from './TextField'

const meta = {
  title: 'Form/FieldGrid',
  component: FieldGrid,
  args: {
    children: (
      <>
        <TextField label="First name" required />
        <TextField label="Last name" required />
        <TextField label="Email" type="email" required />
        <TextField label="Phone" type="tel" />
        <TextField label="Street address" required span={2} />
        <TextField label="City" required />
        <TextField label="State" required />
        <TextField label="ZIP code" required />
        <TextField label="Notes" multiline minRows={2} span="full" />
      </>
    ),
  },
} satisfies Meta<typeof FieldGrid>

export default meta
type Story = StoryObj<typeof meta>

/** 3 columns on wide screens, 2 on tablets, 1 on phones. Resize the window to see it change. */
export const ThreeColumns: Story = {}
export const TwoColumnsMax: Story = { args: { columns: 2 } }
export const Phone: Story = { globals: { viewport: { value: 'mobile1' } } }
