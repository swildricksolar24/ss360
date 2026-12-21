import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { SelectField, type SelectFieldProps } from './SelectField'

const options = [
  { value: 'AZ', label: 'Arizona' },
  { value: 'CA', label: 'California' },
  { value: 'NV', label: 'Nevada' },
]

function Controlled(props: Omit<SelectFieldProps, 'value' | 'onChange'> & { initial?: string }) {
  const [value, setValue] = useState(props.initial ?? '')
  return <SelectField {...props} value={value} onChange={setValue} />
}

const meta = {
  title: 'Form/SelectField',
  component: SelectField,
  args: { label: 'State', options, value: '', onChange: () => {} },
  render: (args) => (
    <div style={{ maxWidth: 360 }}>
      <Controlled {...args} initial={args.value} />
    </div>
  ),
} satisfies Meta<typeof SelectField>

export default meta
type Story = StoryObj<typeof meta>

export const Required: Story = { args: { required: true, value: 'AZ' } }
export const Optional: Story = {
  args: { label: 'Utility', options: [{ value: 'u1', label: 'Sample Power Co.' }] },
}
export const WithError: Story = { args: { required: true, error: 'Choose a state' } }
