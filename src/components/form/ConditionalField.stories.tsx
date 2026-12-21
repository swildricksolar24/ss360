import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ConditionalField } from './ConditionalField'
import { FieldGrid } from './FieldGrid'
import { RadioCards } from './RadioCards'
import { TextField } from './TextField'

function Demo({ initial }: { initial: string }) {
  const [type, setType] = useState(initial)
  return (
    <FieldGrid>
      <RadioCards
        label="Proposal type"
        name="type"
        required
        value={type}
        onChange={setType}
        options={[
          { value: 'solar-battery', label: 'Solar + Battery' },
          { value: 'solar', label: 'Solar only' },
          { value: 'battery', label: 'Battery only' },
        ]}
      />
      <ConditionalField value={type} showWhen={['solar-battery', 'battery']} title="Battery details">
        <FieldGrid>
          <TextField label="Battery brand" required />
          <TextField label="Battery quantity" required type="number" />
        </FieldGrid>
      </ConditionalField>
    </FieldGrid>
  )
}

const meta = {
  title: 'Form/ConditionalField',
  component: ConditionalField,
  args: { value: '', showWhen: '', children: null },
  render: () => <Demo initial="solar-battery" />,
} satisfies Meta<typeof ConditionalField>

export default meta
type Story = StoryObj<typeof meta>

/** Battery details show for "Solar + Battery" and "Battery only", and go away for "Solar only". */
export const Shown: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('group', { name: 'Battery details' })).toBeInTheDocument()
    await userEvent.click(canvas.getByText('Solar only'))
    await waitFor(() =>
      expect(canvas.queryByRole('group', { name: 'Battery details' })).not.toBeInTheDocument(),
    )
  },
}
export const Hidden: Story = { render: () => <Demo initial="solar" /> }
