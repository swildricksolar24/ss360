import type { Meta, StoryObj } from '@storybook/react-vite'
import type { UseQueryResult } from '@tanstack/react-query'
import { useState } from 'react'
import { expect, fn, screen, userEvent, within } from 'storybook/test'
import type { Chat } from '../../api/types'
import { sampleChat } from '../../mocks/data/chat'
import { withRouter } from '../../test/withRouter'
import { ChatWindow } from './ChatWindow'
import { emptyDraft } from './message'
import { startingPlace } from './place'

const chat = sampleChat()
const loaded = (data: Chat) => ({ data, isPending: false, isLoadingError: false }) as UseQueryResult<Chat>
const nothing = async () => {}

/**
 * The chat with the Solar Topps team, from the chat button in the top bar or the Support panel. It
 * floats over the page at the bottom right, can be moved and shrunk, and fills a phone's screen.
 */
const meta = {
  title: 'Layout/Chat/ChatWindow',
  component: ChatWindow,
  parameters: { layout: 'fullscreen', docs: { story: { inline: false, height: '760px' } } },
  decorators: [withRouter('/dashboard')],
  args: {
    chat: loaded(chat),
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
    place: startingPlace,
    onPlace: fn(),
    onClose: fn(),
    onSay: fn(),
  },
  render: function Render(args) {
    const [draft, setDraft] = useState(args.draft)
    const [place, setPlace] = useState(args.place)
    return <ChatWindow {...args} draft={draft} onDraft={setDraft} place={place} onPlace={setPlace} />
  },
} satisfies Meta<typeof ChatWindow>

export default meta
type Story = StoryObj<typeof meta>

export const Open: Story = {}
/** Shorter, to see more of the page. */
export const Shrunk: Story = { args: { place: { ...startingPlace, tall: false } } }
export const Phone: Story = {
  args: { phone: true },
  globals: { viewport: { value: 'mobile1', isRotated: false } },
}
export const Loading: Story = {
  args: { chat: { isPending: true, isLoadingError: false } as UseQueryResult<Chat> },
}
export const NotLoaded: Story = {
  args: {
    chat: { isPending: false, isLoadingError: true, refetch: fn() } as unknown as UseQueryResult<Chat>,
  },
}
/** The first message ever. */
export const Empty: Story = { args: { chat: loaded({ ...chat, messages: [], lastReadId: null }) } }

export const TeamIsTyping: Story = {
  args: { chat: loaded({ ...chat, typing: 'nia', lastReadId: 'm10' }) },
}
/** One message on its way, and one that didn't get through. */
export const SendingAndNotSent: Story = {
  args: {
    chat: loaded({ ...chat, lastReadId: 'm10' }),
    outbox: (['failed', 'sending'] as const).map((state) => ({
      ...chat.messages[1],
      id: state,
      text: state === 'failed' ? 'I sent it this morning.' : 'They signed it already!',
      seenBy: [],
      state,
    })),
  },
}
export const Replying: Story = { args: { draft: { ...emptyDraft, text: 'On its way', replyTo: 'm10' } } }
export const Editing: Story = {
  args: { draft: { ...emptyDraft, text: chat.messages[4].text, editing: 'm5' } },
}
export const FilesToSend: Story = {
  args: {
    draft: {
      ...emptyDraft,
      files: [
        { name: 'Utility bill.pdf', size: 412_000, kind: 'document', url: 'data:,1' },
        { name: 'Main panel.jpg', size: 2_300_000, kind: 'image', url: 'data:,2' },
      ],
    },
  },
}
/** After typing @. # does the same for accounts, sites and proposals. */
export const NamingSomeone: Story = {
  play: async () => {
    await userEvent.type(await screen.findByRole('textbox', { name: 'Message' }), 'Ask @')
    await expect(await screen.findByRole('listbox', { name: 'Suggestions' })).toBeInTheDocument()
  },
}
export const Search: Story = {
  play: async () => {
    await userEvent.type(await screen.findByRole('searchbox', { name: 'Search chat' }), 'photo')
    await expect(await screen.findByText('1 message found')).toBeInTheDocument()
  },
}
export const Details: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Details' }))
    await expect(await screen.findByRole('region', { name: 'Chat Members' })).toBeInTheDocument()
  },
}
export const MessageOptions: Story = {
  play: async () => {
    const [, mine] = await screen.findAllByRole('article', { name: /^You/ })
    await userEvent.click(within(mine).getByRole('button', { name: 'Message options' }))
    await expect(await screen.findByRole('menuitem', { name: 'Info' })).toBeInTheDocument()
  },
}
