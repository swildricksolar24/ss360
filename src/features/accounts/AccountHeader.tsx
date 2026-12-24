import Add from '@mui/icons-material/Add'
import OpenInNew from '@mui/icons-material/OpenInNew'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router'
import type { Account } from '../../api/types'
import { formatDate } from '../../lib/format'
import { designStudioUrl, newProposalPath } from '../../lib/paths'
import { textStyle } from '../../theme'
import { accountCard, accountCardPadding } from './accountCard'

/** Request forms still to be rebuilt. */
const comingRequests = ['STF Credit Check']

export type AccountRequest = 'design' | 'survey' | 'survey complete' | 'site'

export interface AccountHeaderProps {
  account: Account
  /** The site on screen, or empty when the account has none. */
  siteNumber: string
  /** The property address, which switches sites on accounts with several. */
  picker?: ReactNode
  /** Whether Add Proposal is here. The account's menu has it on bigger screens. */
  addProposal?: boolean
  /** Opens one of the forms. */
  onRequest: (request: AccountRequest) => void
  onNotBuilt: (form: string) => void
  /** Live's buttons for the office and the DRM, who don't send design requests. */
  forOffice?: boolean
  /** Whether they may add a site. On live a DRM sees the button, switched off. */
  canAddSite?: boolean
  /** Adds the office's Site Survey Complete. */
  surveyComplete?: boolean
}

/** The card at the top of the account page: who it is, which property, and what can be started from here. */
export function AccountHeader({
  account,
  siteNumber,
  picker,
  addProposal = true,
  onRequest,
  onNotBuilt,
  forOffice = false,
  surveyComplete = false,
  canAddSite = true,
}: AccountHeaderProps) {
  return (
    <Box
      component="header"
      sx={{
        ...accountCard,
        p: accountCardPadding,
        display: 'flex',
        alignItems: 'flex-start',
        flexWrap: 'wrap',
        gap: 2,
      }}
    >
      <Box sx={{ flex: '1 1 300px', minWidth: 0 }}>
        <Typography variant="h1">{account.name}</Typography>
        <Typography sx={{ color: 'st.soft', mt: 0.5, overflowWrap: 'anywhere' }}>
          {[account.email, account.phone].filter(Boolean).join(' · ')}
        </Typography>
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '4px 18px',
            mt: 1.25,
            ...textStyle.small,
            color: 'text.secondary',
            '& b': { color: 'text.primary', fontWeight: 600 },
          }}
        >
          <span>
            Account <b>{account.accountNumber}</b>
          </span>
          <span>
            Rep <b>{account.accountRep}</b>
          </span>
          <span>
            Source <b>{account.source}</b>
          </span>
          <span>
            Updated <b>{formatDate(account.lastModified)}</b>
          </span>
          <Box
            component="span"
            sx={{
              fontWeight: 600,
              color: account.status === 'Active' ? 'secondary.main' : 'text.secondary',
            }}
          >
            {account.status}
          </Box>
        </Box>
      </Box>
      {picker && <Box sx={{ flexBasis: '100%', pt: 0.75 }}>{picker}</Box>}
      <Box
        role="group"
        aria-label="Account actions"
        sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, flexBasis: '100%' }}
      >
        {/* The two "add" buttons stay side by side, and share the row on a phone. */}
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 1,
            flexBasis: { xs: '100%', sm: 'auto' },
            '&& .MuiButton-root': { flex: { xs: '1 0 auto', sm: 'none' }, px: { xs: 0.75, sm: 1.5 } },
            '&& .MuiButton-startIcon': { mr: { xs: 0.5, sm: 1 } },
          }}
        >
          {/* A proposal is for a site, so an account without one can't have a proposal yet. */}
          {addProposal && (
            <Button
              component={RouterLink}
              to={newProposalPath(account.accountNumber, siteNumber)}
              size="small"
              variant="contained"
              startIcon={<Add />}
              disabled={!siteNumber}
            >
              Add Proposal
            </Button>
          )}
          <Button
            size="small"
            variant="contained"
            startIcon={<Add />}
            disabled={!canAddSite}
            onClick={() => onRequest('site')}
          >
            Add Site
          </Button>
        </Box>
        {!forOffice && (
          <Button
            size="small"
            variant="outlined"
            href={designStudioUrl}
            target="_blank"
            rel="noopener"
            endIcon={<OpenInNew titleAccess="(opens in a new tab)" />}
          >
            Design Studio
          </Button>
        )}
        {!forOffice && (
          <Button size="small" variant="outlined" disabled={!siteNumber} onClick={() => onRequest('design')}>
            Design Request
          </Button>
        )}
        <Button size="small" variant="outlined" disabled={!siteNumber} onClick={() => onRequest('survey')}>
          Survey Request
        </Button>
        {surveyComplete && (
          <Button
            size="small"
            variant="outlined"
            disabled={!siteNumber}
            onClick={() => onRequest('survey complete')}
          >
            Site Survey Complete
          </Button>
        )}
        {comingRequests.map((f) => (
          <Button key={f} size="small" variant="outlined" onClick={() => onNotBuilt(f)}>
            {f}
          </Button>
        ))}
      </Box>
    </Box>
  )
}
