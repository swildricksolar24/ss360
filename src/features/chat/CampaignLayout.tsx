import CloseIcon from '@mui/icons-material/Close'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import { useId, type ReactNode } from 'react'
import { Link as RouterLink } from 'react-router'
import type { CampaignContact } from '../../api/types'
import { CountBadge } from '../../components/data'
import { layout } from '../../theme'
import { PersonAvatar } from './ChatMessageItem'

export interface CampaignLayoutProps {
  title: string
  aside?: string
  /** Beside the title. */
  action?: ReactNode
  /** The message, or what to do before writing it. */
  children: ReactNode
  /** Stays at the bottom. */
  footer?: ReactNode
  contacts: CampaignContact[]
  /** Under the "Contact List" heading. */
  contactsAction?: ReactNode
  /** Takes someone off the list. Left out once it is sent. */
  onRemove?: (id: string) => void
  emptyContacts: string
}

/**
 * A message to several people: its name on top, the message, and who gets it on the right. The contacts
 * go under the message where there is no room beside it.
 */
export function CampaignLayout({
  title,
  aside,
  action,
  children,
  footer,
  contacts,
  contactsAction,
  onRemove,
  emptyContacts,
}: CampaignLayoutProps) {
  const contactsId = useId()
  return (
    <>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 0.5,
          pl: 2,
          pr: 0.5,
          py: 1,
          minHeight: layout.topBarHeight + 4,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h2" sx={{ overflowWrap: 'anywhere' }}>
            {title}
          </Typography>
          {aside && (
            <Typography variant="caption" component="p" color="textSecondary" sx={{ m: 0 }}>
              {aside}
            </Typography>
          )}
        </Box>
        {action}
        <IconButton
          component={RouterLink}
          to="/chat"
          aria-label="Close message"
          title="Close"
          sx={{ ml: 'auto' }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            lg: `minmax(0, 1fr) ${layout.campaignContactsWidth}px`,
          },
          gridTemplateRows: { xs: 'auto minmax(0, 1fr) auto', lg: 'minmax(0, 1fr) auto' },
          gridTemplateAreas: {
            xs: '"message" "contacts" "footer"',
            lg: '"message contacts" "footer contacts"',
          },
        }}
      >
        <Box
          sx={{
            gridArea: 'message',
            p: 1.5,
            overflowY: 'auto',
            // Leaves room for the contacts under a long message.
            maxHeight: { xs: layout.chatHeight / 2, lg: 'none' },
          }}
        >
          {children}
        </Box>
        <Box
          component="section"
          aria-labelledby={contactsId}
          sx={{
            gridArea: 'contacts',
            minHeight: 0,
            p: 1.5,
            overflowY: 'auto',
            borderLeft: { lg: 1 },
            borderTop: { xs: 1, lg: 0 },
            borderColor: { xs: 'divider', lg: 'divider' },
          }}
        >
          <Typography
            id={contactsId}
            variant="subtitle2"
            component="h3"
            sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}
          >
            Contact List <CountBadge count={contacts.length} />
          </Typography>
          {contactsAction}
          {contacts.length === 0 && (
            <Typography variant="body2" color="textSecondary" sx={{ mt: 1.5 }}>
              {emptyContacts}
            </Typography>
          )}
          <Box
            component="ul"
            aria-labelledby={contactsId}
            sx={{ listStyle: 'none', m: 0, mt: 1, p: 0, display: 'grid', gap: 1 }}
          >
            {contacts.map((contact) => (
              <Box component="li" key={contact.id} sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                <PersonAvatar member={contact} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="subtitle2" component="p" sx={{ m: 0 }}>
                    {contact.name}
                  </Typography>
                  <Typography variant="caption" component="p" color="textSecondary" sx={{ m: 0 }}>
                    {contact.role} · {contact.online ? 'Online' : 'Offline'}
                  </Typography>
                </Box>
                {onRemove && (
                  <IconButton
                    size="small"
                    aria-label={`Remove ${contact.name}`}
                    title="Remove"
                    onClick={() => onRemove(contact.id)}
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>
                )}
              </Box>
            ))}
          </Box>
        </Box>
        {footer && <Box sx={{ gridArea: 'footer', minWidth: 0 }}>{footer}</Box>}
      </Box>
    </>
  )
}
