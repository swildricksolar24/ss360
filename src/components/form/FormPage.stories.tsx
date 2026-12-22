import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { FieldGrid } from './FieldGrid'
import { FormActions } from './FormActions'
import { FormPage } from './FormPage'
import { FormSection } from './FormSection'
import { FormStandardExample } from './FormStandardExample'
import { TextField } from './TextField'

const meta = {
  title: 'Form/FormPage',
  component: FormPage,
  parameters: { layout: 'fullscreen' },
  args: {
    overline: 'Design request',
    title: 'New design request',
    actions: <FormActions primaryLabel="Submit request" cancelLabel="Cancel" />,
    children: (
      <FormSection title="Customer" description="Who the system is for.">
        <FieldGrid>
          <TextField label="First name" required />
          <TextField label="Last name" required />
          <TextField label="Company" />
        </FieldGrid>
      </FormSection>
    ),
  },
} satisfies Meta<typeof FormPage>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** Every pattern together, on a made-up "New design request" form. */
export const FullTemplate: Story = {
  render: () => <FormStandardExample />,
}

/** Submitting empty shows each error under its field. */
export const ShowsErrors: Story = {
  render: () => <FormStandardExample onSubmit={fn()} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Submit request' }))
    await expect(canvas.getByText('Enter a first name')).toBeInTheDocument()
    await expect(canvas.getByText('Choose a proposal type')).toBeInTheDocument()
  },
}

/** Phone width: one column, stacked cards and buttons. */
export const Mobile: Story = {
  render: () => <FormStandardExample />,
  globals: { viewport: { value: 'mobile1' } },
}
