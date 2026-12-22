import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { PageTabs } from './PageTabs'

function Demo() {
  const [value, setValue] = useState<'pending' | 'submitted'>('pending')
  return (
    <PageTabs
      label="Order status"
      value={value}
      onChange={setValue}
      tabs={[
        { value: 'pending', label: 'Pending Submission', count: 4 },
        { value: 'submitted', label: 'Submitted', count: 9 },
      ]}
    />
  )
}

type Tab = 'details' | 'proposals' | 'orders' | 'notes'

function CompactDemo() {
  const [value, setValue] = useState<Tab>('details')
  return (
    <PageTabs
      label="Account"
      compact
      value={value}
      onChange={setValue}
      tabs={[
        { value: 'details', label: 'Details' },
        { value: 'proposals', label: 'Proposals', count: 2 },
        { value: 'orders', label: 'Orders', count: 1, warning: 'needs changes' },
        { value: 'notes', label: 'Notes', count: 0 },
      ]}
    />
  )
}

/** Tabs that switch a page's table, with counts like the live portal. */
const meta = { title: 'Data/PageTabs', component: Demo } satisfies Meta<typeof Demo>

export default meta
export const WithCounts: StoryObj<typeof meta> = {}
/** A page's main navigation, packed to the left. An orange badge means something needs attention. */
export const Compact: StoryObj<typeof meta> = { render: () => <CompactDemo /> }
