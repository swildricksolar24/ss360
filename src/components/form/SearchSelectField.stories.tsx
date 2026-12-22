import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect, screen, userEvent } from 'storybook/test'
import { SearchSelectField, type SearchSelectFieldProps } from './SearchSelectField'

function Controlled(props: SearchSelectFieldProps) {
  const [value, setValue] = useState(props.value)
  return <SearchSelectField {...props} value={value} onChange={setValue} />
}

const meta = {
  title: 'Form/SearchSelectField',
  component: SearchSelectField,
  render: (args) => <Controlled {...args} />,
  args: {
    label: 'Community Name',
    options: ['Agave Bend', 'Copper Wren Estates', 'Cottonwood Hollow', 'Juniper Flats'],
    value: '',
    onChange: () => {},
    helperText: 'Type to search.',
  },
} satisfies Meta<typeof SearchSelectField>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Picked: Story = { args: { value: 'Juniper Flats' } }
export const WithError: Story = { args: { required: true, error: 'Pick a community' } }
/** Pick a name, or type one that isn't on the list. */
export const AllowNew: Story = { args: { allowNew: true, value: 'Someone new' } }
export const Searching: Story = {
  play: async () => {
    await userEvent.type(await screen.findByRole('combobox', { name: /^Community Name/ }), 'co')
    await expect(await screen.findAllByRole('option')).toHaveLength(2)
  },
}
