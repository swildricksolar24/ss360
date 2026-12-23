import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import type { SupportContact } from '../../api/types'

export interface SupportContactsProps {
  contacts: SupportContact[]
  onScheduleMeeting: () => void
}

/** Each team's phone numbers and email, as links that call or write. */
export function SupportContacts({ contacts, onScheduleMeeting }: SupportContactsProps) {
  return (
    <Box
      component="ul"
      aria-label="Support teams"
      sx={{ listStyle: 'none', m: 0, p: 0, '& > li + li': { borderTop: 1, borderColor: 'divider' } }}
    >
      {contacts.map(({ team, phones, email, takesMeetings }) => (
        <Box
          component="li"
          key={team}
          sx={{ py: 1.5, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 0.5 }}
        >
          <Typography variant="h3" component="h4">
            {team}
          </Typography>
          {phones.map((phone) => (
            <Link key={phone} href={`tel:+1${phone.replace(/\D/g, '')}`} variant="body2">
              +1 {phone}
            </Link>
          ))}
          <Link href={`mailto:${email}`} variant="body2" sx={{ overflowWrap: 'anywhere' }}>
            {email}
          </Link>
          {takesMeetings && (
            <Link component="button" type="button" variant="body2" onClick={onScheduleMeeting}>
              Schedule a Meeting
            </Link>
          )}
        </Box>
      ))}
    </Box>
  )
}
