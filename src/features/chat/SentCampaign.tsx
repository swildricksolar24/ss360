import Box from '@mui/material/Box'
import type { ChatCampaign } from '../../api/types'
import { formatDateTime } from '../../lib/format'
import { layout } from '../../theme'
import { CampaignLayout } from './CampaignLayout'
import { ChatFileView } from './ChatFiles'
import { MessageText } from './MessageText'

/** A message that went to several people, and who they are. Answers are in each person's own chat. */
export function SentCampaign({ campaign }: { campaign: ChatCampaign }) {
  const { name, sentAt, text, files, contacts } = campaign
  return (
    <CampaignLayout
      title={name}
      aside={`Created At: ${formatDateTime(sentAt)}`}
      contacts={contacts}
      emptyContacts="Contact list not available."
    >
      <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: 'minmax(0, 1fr)' }}>
        {text && <MessageText message={{ text, links: [] }} names={[]} onNavigate={() => {}} />}
        {files.map((file) => (
          <Box key={file.url + file.name} sx={{ maxWidth: layout.chatPictureWidth }}>
            <ChatFileView file={file} />
          </Box>
        ))}
      </Box>
    </CampaignLayout>
  )
}
