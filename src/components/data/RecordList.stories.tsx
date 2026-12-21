import type { Meta, StoryObj } from '@storybook/react-vite'
import { withRouter } from '../../test/withRouter'
import { RecordList } from './RecordList'
import { StatusChip } from './StatusChip'

const meta = {
  title: 'Data/RecordList',
  component: RecordList,
  decorators: [withRouter('/dashboard')],
  args: {
    label: 'Documents not sent',
    emptyText: 'All documents have gone out.',
    items: [
      {
        id: '1',
        title: 'Logan Larkspur',
        detail: 'Morgan Ellis · Agreement not sent, utility packet not sent',
        meta: 'Accepted Dec 2, 2026',
        status: <StatusChip label="Send documents" tone="warning" />,
        to: '/accounts/C1000112/proposals',
      },
      {
        id: '2',
        title: 'Indigo Ironwood',
        detail: 'Jordan Avery · Agreement signed, utility packet not sent',
        meta: 'Accepted Nov 26, 2026',
        status: <StatusChip label="Send documents" tone="warning" />,
        to: '/accounts/C1000109/proposals',
      },
    ],
  },
} satisfies Meta<typeof RecordList>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Empty: Story = { args: { items: [] } }
