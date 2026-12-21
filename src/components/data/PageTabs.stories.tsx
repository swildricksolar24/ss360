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

/** Tabs that switch a page's table, with counts like the live portal. */
const meta = { title: 'Data/PageTabs', component: Demo } satisfies Meta<typeof Demo>

export default meta
export const WithCounts: StoryObj<typeof meta> = {}
