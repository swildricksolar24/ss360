import Box from '@mui/material/Box'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { chatContacts, isOnline, sampleCampaign } from '../../mocks/data/chat'
import { dealershipOfUser } from '../../mocks/data/dealerships'
import { withRouter } from '../../test/withRouter'
import { ChatPageView } from './ChatPageView'
import { ContactPicker } from './ContactPicker'
import { emptyDraft } from './message'
import { NewCampaign } from './NewCampaign'
import { SentCampaign } from './SentCampaign'

const people = chatContacts().map((user, i) => ({
  ...user,
  company: dealershipOfUser(user.id).company,
  online: isOnline(user),
  favorite: i < 2,
  lastMessage:
    i < 4 ? { text: 'The new utility bill is uploaded.', sentAt: `2026-12-${20 - i}T09:15:00` } : null,
  unread: i === 1 ? 2 : 0,
  mentioned: i === 1,
}))

const campaign = sampleCampaign()

function Writing({ picked = 3 }: { picked?: number }) {
  const [draft, setDraft] = useState(emptyDraft)
  const [name, setName] = useState('Campaign 2')
  return (
    <NewCampaign
      name={name}
      onName={setName}
      contacts={people.slice(0, picked)}
      onRemove={() => {}}
      onAddContacts={() => {}}
      draft={draft}
      onDraft={setDraft}
      onSend={async () => {}}
      onSay={() => {}}
    />
  )
}

/** The office's Chat page, before a conversation is opened (live: /chat). Everyone here is made up. */
const meta = {
  title: 'Pages/Order Processor Admin/Chat',
  component: ChatPageView,
  args: { people, openId: null, onChange: () => {}, campaigns: [campaign], onMessageSeveral: () => {} },
  decorators: [
    (Story) => (
      <Box sx={{ display: 'flex', flexDirection: 'column' }}>
        <Story />
      </Box>
    ),
    withRouter('/chat'),
  ],
} satisfies Meta<typeof ChatPageView>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
/** Someone is writing to several people, so the button is off. */
export const MessageToSeveral: Story = {
  args: { onMessageSeveral: undefined, conversation: <Writing /> },
}
export const NobodyPicked: Story = {
  args: { onMessageSeveral: undefined, conversation: <Writing picked={0} /> },
}
export const SentToSeveral: Story = {
  args: { openCampaignId: campaign.id, conversation: <SentCampaign campaign={campaign} /> },
}
export const SelectContacts: Story = {
  render: () => (
    <ContactPicker people={people} picked={[people[0].id]} onPick={() => {}} onClose={() => {}} />
  ),
}
export const SentToSeveralOnAPhone: Story = {
  args: { ...SentToSeveral.args, phone: true },
  globals: { viewport: { value: 'mobile1', isRotated: false } },
}
export const Phone: Story = {
  args: { phone: true },
  globals: { viewport: { value: 'mobile1', isRotated: false } },
}
