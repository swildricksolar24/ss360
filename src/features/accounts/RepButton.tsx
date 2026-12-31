import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import Divider from '@mui/material/Divider'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { useAccountRep } from '../../api/accounts'
import { Contact, ContactButton } from './ContactButton'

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
  const [open, setOpen] = useState(false)
  const query = useAccountRep(accountNumber, open)
  const info = query.data
  return (
    <ContactButton name={name} label="Account Rep" onOpen={setOpen}>
      {info ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {info.rep ? (
            <>
              <Contact heading="Account Rep" person={info.rep} />
              <Divider />
              <Contact heading="Dealer" person={info.dealer} company={info.dealer.company} />
            </>
          ) : (
            <Contact heading="Account Rep" person={info.dealer} company={info.dealer.company} />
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
    </ContactButton>
  )
}
