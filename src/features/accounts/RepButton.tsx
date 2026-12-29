import EmailOutlined from '@mui/icons-material/EmailOutlined'
import PhoneOutlined from '@mui/icons-material/PhoneOutlined'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import Divider from '@mui/material/Divider'
import Link from '@mui/material/Link'
import Popover from '@mui/material/Popover'
import Typography from '@mui/material/Typography'
import { useId, useState } from 'react'
import { useAccountRep } from '../../api/accounts'
import type { RepContact } from '../../api/types'
import { layout, textStyle } from '../../theme'

/** One person on the card: who they are, then how to reach them. */
function Person({ heading, person, company }: { heading: string; person: RepContact; company?: string }) {
  const id = useId()
  const digits = person.phone.replace(/\D/g, '')
  return (
    <Box component="section" aria-labelledby={id} sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
      <Typography id={id} component="h2" sx={{ ...textStyle.tiny, color: 'text.secondary' }}>
        {heading}
      </Typography>
      <Typography sx={textStyle.itemTitle}>{person.name}</Typography>
      <Typography variant="body2" color="textSecondary">
        {[person.role, company].filter(Boolean).join(' · ')}
      </Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, mt: 0.5, ...textStyle.small }}>
        {person.phone && (
          <Link href={`tel:${digits}`} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <PhoneOutlined fontSize="small" aria-hidden />
            {person.phone}
          </Link>
        )}
        {person.email && (
          <Link
            href={`mailto:${person.email}`}
            sx={{ display: 'flex', alignItems: 'center', gap: 1, overflowWrap: 'anywhere' }}
          >
            <EmailOutlined fontSize="small" aria-hidden />
            {person.email}
          </Link>
        )}
      </Box>
    </Box>
  )
}

export interface RepButtonProps {
  accountNumber: string
  /** The rep's name, shown until the card opens. */
  name: string
}

/**
 * The account rep's name in the account's card. A click opens how to reach them: an energy consultant
 * with the dealer they work for under them, or just the dealer when the dealer looks after it.
 */
export function RepButton({ accountNumber, name }: RepButtonProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const query = useAccountRep(accountNumber, anchor !== null)
  const info = query.data
  return (
    <>
      <Link
        component="button"
        type="button"
        aria-haspopup="dialog"
        aria-expanded={anchor !== null}
        aria-label={`Account Rep: ${name}. See how to reach them`}
        onClick={(event) => setAnchor(event.currentTarget)}
        sx={{ font: 'inherit', fontWeight: 'inherit', verticalAlign: 'baseline' }}
      >
        {name}
      </Link>
      <Popover
        open={anchor !== null}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{
          paper: {
            role: 'dialog',
            'aria-label': 'Account Rep',
            sx: { mt: 1, p: 2, width: layout.tablePopoverWidth, maxWidth: 'calc(100vw - 32px)' },
          },
        }}
      >
        {info ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {info.rep ? (
              <>
                <Person heading="Account Rep" person={info.rep} />
                <Divider />
                <Person heading="Dealer" person={info.dealer} company={info.dealer.company} />
              </>
            ) : (
              <Person heading="Account Rep" person={info.dealer} company={info.dealer.company} />
            )}
          </Box>
        ) : query.isError ? (
          <Typography variant="body2" color="textSecondary">
            Couldn't load the rep's details. Try again in a moment.
          </Typography>
        ) : (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
            <CircularProgress size={24} aria-label="Loading the rep's details" />
          </Box>
        )}
      </Popover>
    </>
  )
}
