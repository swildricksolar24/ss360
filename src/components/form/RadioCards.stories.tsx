import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect, userEvent, within } from 'storybook/test'
import { RadioCards, type RadioCardsProps } from './RadioCards'

const options = [
  { value: 'solar-battery', label: 'Solar + Battery', description: 'Panels and storage' },
  { value: 'solar', label: 'Solar only', description: 'Panels only' },
  { value: 'battery', label: 'Battery only', description: 'Storage only' },
]

function Controlled(props: RadioCardsProps) {
  const [value, setValue] = useState(props.value)
  return <RadioCards {...props} value={value} onChange={setValue} />
}

const meta = {
  title: 'Form/RadioCards',
  component: RadioCards,
  args: {
    label: 'Proposal type',
    name: 'proposalType',
    required: true,
    options,
    value: '',
    onChange: () => {},
  },
  render: (args) => <Controlled {...args} />,
} satisfies Meta<typeof RadioCards>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByText('Solar only'))
    await expect(canvas.getByRole('radio', { name: 'Solar only' })).toBeChecked()
  },
}
export const Selected: Story = { args: { value: 'solar-battery' } }
export const WithHelpAndError: Story = {
  args: { helperText: 'Pick the system the customer wants.', error: 'Choose a proposal type' },
}
export const Phone: Story = { globals: { viewport: { value: 'mobile1' } } }
