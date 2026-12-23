import AddIcon from '@mui/icons-material/Add'
import EditOutlined from '@mui/icons-material/EditOutlined'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import { useRef, useState } from 'react'
import type { CampaignContact, NewChatCampaign } from '../../api/types'
import { FormDialog, TextField } from '../../components/form'
import { CampaignLayout } from './CampaignLayout'
import { ChatComposer } from './ChatComposer'
import { emptyDraft, toChatFiles, type Draft } from './message'

export interface NewCampaignProps {
  name: string
  onName: (name: string) => void
  contacts: CampaignContact[]
  onRemove: (id: string) => void
  /** Opens "Select Contacts" again. */
  onAddContacts: () => void
  draft: Draft
  onDraft: (draft: Draft) => void
  /** Sends it to everyone on the list, each in their own chat. */
  onSend: (campaign: NewChatCampaign) => Promise<unknown>
  /** Something to tell the person, e.g. that it was sent. */
  onSay: (text: string) => void
  phone?: boolean
}

/** Writing one message to several people. */
export function NewCampaign({
  name,
  onName,
  contacts,
  onRemove,
  onAddContacts,
  draft,
  onDraft,
  onSend,
  onSay,
  phone = false,
}: NewCampaignProps) {
  const input = useRef<HTMLTextAreaElement>(null)
  const [naming, setNaming] = useState(false)
  const [sending, setSending] = useState(false)
  // The same id when it is sent again, so nobody gets it twice.
  const [id] = useState(() => crypto.randomUUID())

  async function send({ text, files }: Draft) {
    setSending(true)
    try {
      await onSend({ id, name, contactIds: contacts.map((c) => c.id), text: text.trim(), files })
    } catch {
      setSending(false)
      onSay("Couldn't send the message. Check your connection and try again.")
    }
  }
  function addFiles(added: File[]) {
    const { files, wrong } = toChatFiles(added)
    if (wrong.length) onSay(`The chat can't take this type of file: ${wrong.join(', ')}`)
    onDraft({ ...draft, files: [...draft.files, ...files] })
  }

  return (
    <>
      <CampaignLayout
        title={name}
        action={
          <IconButton aria-label="Change campaign name" title="Change name" onClick={() => setNaming(true)}>
            <EditOutlined fontSize="small" />
          </IconButton>
        }
        contacts={contacts}
        onRemove={sending ? undefined : onRemove}
        emptyContacts="You haven't selected any contacts."
        contactsAction={
          <Button
            size="small"
            variant="outlined"
            endIcon={<AddIcon />}
            onClick={onAddContacts}
            disabled={sending}
          >
            Add Additional Contacts
          </Button>
        }
        footer={
          contacts.length > 0 && (
            <ChatComposer
              draft={draft}
              onChange={onDraft}
              people={[]}
              plain
              onSend={() => void send(draft)}
              onSendVoice={(file) => void send({ ...emptyDraft, files: toChatFiles([file]).files })}
              onAddFiles={addFiles}
              onCancelEdit={() => {}}
              onSay={onSay}
              saving={sending}
              enterSends={!phone}
              inputRef={input}
            />
          )
        }
      >
        <Typography color="textSecondary">
          {contacts.length
            ? 'Everyone on the list gets this message in their own chat with you. They won’t see who else got it.'
            : 'You need to add contacts to send a message.'}
        </Typography>
      </CampaignLayout>
      {naming && (
        <CampaignName
          name={name}
          onSave={(next) => {
            onName(next)
            setNaming(false)
          }}
          onClose={() => setNaming(false)}
        />
      )}
    </>
  )
}

interface CampaignNameProps {
  name: string
  onSave: (name: string) => void
  onClose: () => void
}

function CampaignName({ name, onSave, onClose }: CampaignNameProps) {
  const [value, setValue] = useState(name)
  const [checked, setChecked] = useState(false)
  const next = value.trim()
  return (
    <FormDialog
      title="Campaign Name"
      size="sm"
      submitLabel="Update Campaign Name"
      onSubmit={() => (next ? onSave(next) : setChecked(true))}
      onClose={onClose}
    >
      <TextField
        label="Campaign Name"
        required
        autoFocus
        value={value}
        onChange={(event) => setValue(event.target.value)}
        error={checked && !next ? 'Enter a campaign name.' : undefined}
      />
    </FormDialog>
  )
}
