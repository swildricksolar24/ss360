import type { Meta, StoryObj } from '@storybook/react-vite'
import type { UseQueryResult } from '@tanstack/react-query'
import { QueryState } from './QueryState'

function Demo({ state }: { state: 'loading' | 'error' }) {
  const query = (state === 'loading'
    ? { isPending: true, isError: false }
    : {
        isPending: false,
        isError: true,
        refetch: () => Promise.resolve(),
      }) as unknown as UseQueryResult<string>
  return (
    <QueryState query={query} label="accounts">
      {(data) => data}
    </QueryState>
  )
}

/** What every page shows while its data loads, and if it fails. */
const meta = { title: 'Data/QueryState', component: Demo } satisfies Meta<typeof Demo>

export default meta
type Story = StoryObj<typeof meta>

export const Loading: Story = { args: { state: 'loading' } }
export const Failed: Story = { args: { state: 'error' } }
