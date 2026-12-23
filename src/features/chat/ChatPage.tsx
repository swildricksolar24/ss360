import type { Theme } from '@mui/material/styles'
import Snackbar from '@mui/material/Snackbar'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useChangeChatPeople, useChatCampaigns, useChatPeople, useSendCampaign } from '../../api/chat'
import type { ChatPerson } from '../../api/types'
import { QueryState } from '../../components/data'
import { campaignPath } from '../../lib/paths'
import { ChatPageView } from './ChatPageView'
import { ContactPicker } from './ContactPicker'
import { useKeptCampaign } from './keptChats'
import { NewCampaign } from './NewCampaign'
import { PersonChat } from './PersonChat'
import { SentCampaign } from './SentCampaign'

/** /chat, for the office and DRMs. `?person=:id` opens a conversation, `?campaign=:id` a message to several people. */
export function ChatPage() {
  return (
    <QueryState query={useChatPeople()} label="your chats">
      {(people) => <Chats people={people} />}
    </QueryState>
  )
}

function Chats({ people }: { people: ChatPerson[] }) {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const phone = useMediaQuery((theme: Theme) => theme.breakpoints.down('sm'))
  const change = useChangeChatPeople()
  const campaigns = useChatCampaigns().data ?? []
  const sendCampaign = useSendCampaign()
  const kept = useKeptCampaign()
  const [picking, setPicking] = useState(false)
  const [said, setSaid] = useState<string | null>(null)

  const open = people.find((p) => p.id === params.get('person'))
  const campaignId = params.get('campaign')
  const writing = campaignId === 'new'
  const campaign = campaigns.find((c) => c.id === campaignId)
  const contacts = people.filter((p) => kept.contactIds.includes(p.id))

  return (
    <>
      <ChatPageView
        people={people}
        openId={open?.id ?? null}
        onChange={change.mutate}
        campaigns={campaigns}
        openCampaignId={campaign?.id}
        onMessageSeveral={writing ? undefined : () => setPicking(true)}
        phone={phone}
        conversation={
          writing ? (
            <NewCampaign
              name={kept.name ?? `Campaign ${campaigns.length + 1}`}
              onName={(name) => kept.change({ name })}
              contacts={contacts}
              onRemove={(id) => kept.change({ contactIds: kept.contactIds.filter((c) => c !== id) })}
              onAddContacts={() => setPicking(true)}
              draft={kept.draft}
              onDraft={(draft) => kept.change({ draft })}
              onSend={async (message) => {
                await sendCampaign.mutateAsync(message)
                kept.clear()
                setSaid(
                  `Message sent to ${contacts.length} ${contacts.length === 1 ? 'contact' : 'contacts'}.`,
                )
                void navigate('/chat')
              }}
              onSay={setSaid}
              phone={phone}
            />
          ) : campaign ? (
            <SentCampaign campaign={campaign} />
          ) : (
            open && <PersonChat key={open.id} person={open} phone={phone} />
          )
        }
      />
      {picking && (
        <ContactPicker
          people={people}
          picked={contacts.map((c) => c.id)}
          onPick={(contactIds) => {
            kept.change({ contactIds })
            setPicking(false)
            if (!writing) void navigate(campaignPath())
          }}
          onClose={() => setPicking(false)}
        />
      )}
      <Snackbar
        open={said !== null}
        autoHideDuration={5000}
        onClose={(_, reason) => reason !== 'clickaway' && setSaid(null)}
        message={said}
      />
    </>
  )
}
