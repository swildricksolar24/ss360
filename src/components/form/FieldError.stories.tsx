import FormHelperText from '@mui/material/FormHelperText'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { FieldError } from './FieldError'

/** ST "Error": × + Tiny Regular, System Red. Every form wrapper shows its `error` this way. */
const meta = {
  title: 'Form/FieldError',
  component: FieldError,
  args: { children: 'Enter a valid email, like name@company.com' },
  render: (args) => (
    <FormHelperText error>
      <FieldError {...args} />
    </FormHelperText>
  ),
} satisfies Meta<typeof FieldError>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
