import Box from '@mui/material/Box'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { UseQueryResult } from '@tanstack/react-query'
import { useState } from 'react'
import { fn } from 'storybook/test'
import type { Chat } from '../../api/types'
import { sampleSiteChat } from '../../mocks/data/chat'
import { orders } from '../../mocks/data/dealer'
import { withRouter } from '../../test/withRouter'
import { emptyDraft } from './message'
import { SiteChatView } from './SiteChatView'

const loaded = (data: Chat) => ({ data, isPending: false, isLoadingError: false }) as UseQueryResult<Chat>
const chatAbout = (status: string) =>
  loaded(sampleSiteChat(orders.find((o) => o.orderStatus === status)!.siteNumber))
const nothing = async () => {}

/** A site's own conversation, on the account page's Chats tab. */
const meta = {
  title: 'Pages/Dealer/SiteChat',
  component: SiteChatView,
  decorators: [
    (Story) => (
      <Box sx={{ display: 'flex', flexDirection: 'column' }}>
        <Story />
      </Box>
    ),
    withRouter(),
  ],
  args: {
    address: '3318 Cholla St',
    chat: chatAbout('Requires Attention'),
    outbox: [],
    draft: emptyDraft,
    onDraft: fn(),
    calls: {
      send: fn(),
      retry: fn(),
      discard: fn(),
      edit: nothing,
      remove: nothing,
      react: nothing,
      markRead: nothing,
    },
    onSay: fn(),
  },
  render: function Render(args) {
    const [draft, setDraft] = useState(args.draft)
    return <SiteChatView {...args} draft={draft} onDraft={setDraft} />
  },
} satisfies Meta<typeof SiteChatView>

export default meta
type Story = StoryObj<typeof meta>

/** The team sent the order back, and says so here. */
export const UnreadMessage: Story = {}
export const NothingNew: Story = { args: { chat: chatAbout('Approved') } }
export const NoMessagesYet: Story = { args: { chat: loaded(sampleSiteChat('none')) } }
export const Phone: Story = {
  args: { phone: true },
  globals: { viewport: { value: 'mobile1', isRotated: false } },
}
