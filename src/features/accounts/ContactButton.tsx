import EmailOutlined from '@mui/icons-material/EmailOutlined'
import PhoneOutlined from '@mui/icons-material/PhoneOutlined'
import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import Popover from '@mui/material/Popover'
import Typography from '@mui/material/Typography'
import { useId, useState, type ReactNode } from 'react'
import type { Account, RepContact } from '../../api/types'
import { layout, textStyle } from '../../theme'

export interface ContactProps {
  heading: string
  person: Omit<RepContact, 'role'> & { role?: string }
  company?: string | null
}

/** One person on the card: who they are, then how to reach them. */
export function Contact({ heading, person, company }: ContactProps) {
  const id = useId()
  const digits = person.phone.replace(/\D/g, '')
  const about = [person.role, company].filter(Boolean).join(' · ')
  return (
    <Box component="section" aria-labelledby={id} sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
      <Typography id={id} component="h2" sx={{ ...textStyle.tiny, color: 'text.secondary' }}>
        {heading}
      </Typography>
      <Typography sx={textStyle.itemTitle}>{person.name}</Typography>
      {about && (
        <Typography variant="body2" color="textSecondary">
          {about}
        </Typography>
      )}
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
        {!person.phone && !person.email && (
          <Typography variant="body2" color="textSecondary">
            No phone or email on file.
          </Typography>
        )}
      </Box>
    </Box>
  )
}

export interface ContactButtonProps {
  name: string
  /** What the card is called, e.g. "Account Rep". */
  label: string
  /** The card opens or closes, e.g. to load what's in it. */
  onOpen?: (open: boolean) => void
  children: ReactNode
}

/** Someone's name in a page's top card. A click opens a small card with how to reach them. */
export function ContactButton({ name, label, onOpen, children }: ContactButtonProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  return (
    <>
      <Link
        component="button"
        type="button"
        aria-haspopup="dialog"
        aria-expanded={anchor !== null}
        aria-label={`${label}: ${name}. See how to reach them`}
        onClick={(event) => {
          setAnchor(event.currentTarget)
          onOpen?.(true)
        }}
        sx={{ font: 'inherit', fontWeight: 'inherit', verticalAlign: 'baseline', textAlign: 'left' }}
      >
        {name}
      </Link>
      <Popover
        open={anchor !== null}
        anchorEl={anchor}
        onClose={() => {
          setAnchor(null)
          onOpen?.(false)
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{
          paper: {
            role: 'dialog',
            'aria-label': label,
            sx: { mt: 1, p: 1.5, width: layout.tablePopoverWidth, maxWidth: 'calc(100vw - 32px)' },
          },
        }}
      >
        {children}
      </Popover>
    </>
  )
}

/** The customer's name, which opens their phone and email. */
export function CustomerButton({ account }: { account: Account }) {
  // The account's own role is its rep's.
  const { name, phone, email, title, company } = account
  return (
    <ContactButton name={name} label="Customer">
      <Contact
        heading="Customer"
        person={{ name, phone, email, role: title ?? undefined }}
        company={company}
      />
    </ContactButton>
  )
}
