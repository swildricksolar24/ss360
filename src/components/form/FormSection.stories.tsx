import type { Meta, StoryObj } from '@storybook/react-vite'
import { FieldGrid } from './FieldGrid'
import { FormSection } from './FormSection'
import { TextField } from './TextField'

const meta = {
  title: 'Form/FormSection',
  component: FormSection,
  args: {
    title: 'Customer',
    description: 'Who the system is for. Use the name on the utility bill.',
    children: (
      <FieldGrid>
        <TextField label="First name" required />
        <TextField label="Last name" required />
        <TextField label="Email" type="email" required />
      </FieldGrid>
    ),
  },
} satisfies Meta<typeof FormSection>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const OptionalSection: Story = {
  args: {
    title: 'Notes',
    optional: true,
    description: 'Anything the designer should know.',
    children: <TextField label="Notes" multiline minRows={3} />,
  },
}
