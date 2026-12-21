import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect, userEvent, within } from 'storybook/test'
import { CheckboxGroup, type CheckboxGroupProps } from './CheckboxGroup'

const options = [
  { value: 'garage', label: 'Garage' },
  { value: 'outside', label: 'Outside' },
  { value: 'basement', label: 'Basement' },
]

function Controlled(props: CheckboxGroupProps) {
  const [value, setValue] = useState<string[]>([...props.value])
  return <CheckboxGroup {...props} value={value} onChange={setValue} />
}

const meta = {
  title: 'Form/CheckboxGroup',
  component: CheckboxGroup,
  args: { label: 'Battery location', options, value: [], onChange: () => {} },
  render: (args) => <Controlled {...args} />,
} satisfies Meta<typeof CheckboxGroup>

export default meta
type Story = StoryObj<typeof meta>

export const Optional: Story = {}
export const Required: Story = {
  args: { required: true, value: ['garage'] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Outside' }))
    await expect(canvas.getByRole('checkbox', { name: 'Outside' })).toBeChecked()
    await expect(canvas.getByRole('checkbox', { name: 'Garage' })).toBeChecked()
  },
}
export const WithError: Story = { args: { required: true, error: 'Choose at least one location' } }
