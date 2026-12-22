import type { Meta, StoryObj } from '@storybook/react-vite'
import { FieldGrid } from './FieldGrid'
import { FormDialog } from './FormDialog'
import { FormSection } from './FormSection'
import { TextField } from './TextField'

/** The form standard in a window. The title and buttons stay in place while the fields scroll. */
const meta = {
  title: 'Form/FormDialog',
  component: FormDialog,
  args: {
    title: 'Sample form',
    description: 'Avery Quinn · Residential · 12 Sample St, Phoenix, AZ 85004',
    submitLabel: 'Submit',
    onSubmit: () => {},
    onClose: () => {},
    children: (
      <FormSection title="Details" headingLevel={3}>
        <FieldGrid columns={1}>
          <TextField label="Note" multiline minRows={3} />
        </FieldGrid>
      </FormSection>
    ),
  },
} satisfies Meta<typeof FormDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Small: Story = { args: { size: 'sm', requiredNote: false } }
export const Sending: Story = { args: { state: 'sending' } }
export const SendingFailed: Story = { args: { state: 'failed' } }
