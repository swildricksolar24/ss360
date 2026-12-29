import Add from '@mui/icons-material/Add'
import EditOutlined from '@mui/icons-material/EditOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Link from '@mui/material/Link'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { useId, type ReactNode } from 'react'
import { Link as RouterLink } from 'react-router'
import type { Account, Site } from '../../api/types'
import { StatusChip } from '../../components/data'
import { formatDate } from '../../lib/format'
import { newProposalPath } from '../../lib/paths'
import { textStyle } from '../../theme'
import { accountCard, accountCardPadding } from './accountCard'

/** Request forms still to be rebuilt. */
const comingRequests = ['STF Credit Check']

export type AccountRequest = 'design' | 'survey' | 'survey complete' | 'site'

export interface AccountHeaderProps {
  account: Account
  /** The site on screen, or undefined when the account has none. */
  site?: Site
  /** The permit office for the site on screen, once its details have loaded. */
  ahj?: string
  /** The property address, which switches sites on accounts with several (phones and small tablets). */
  picker?: ReactNode
  /** Opens one of the forms. */
  onRequest: (request: AccountRequest) => void
  onNotBuilt: (form: string) => void
  /** Opens the window that changes the name, email and phone. Left out for someone who can't. */
  onEditContact?: () => void
  /** Opens the Lead Status window for the site on screen. Without it, the status is only shown. */
  onEditLeadStatus?: () => void
  /** Live's buttons for the office and the DRM, who don't send design requests. */
  forOffice?: boolean
  /** Whether they may add a site. On live a DRM sees the button, switched off. */
  canAddSite?: boolean
  /** Adds the office's Site Survey Complete. */
  surveyComplete?: boolean
}

/**
 * The card at the top of the account page: the name with its status and an edit button, how to reach
 * them, the facts about the account and the site on screen, then what can be added and the requests
 * that can be sent.
 */
export function AccountHeader({
  account,
  site,
  ahj,
  picker,
  onRequest,
  onNotBuilt,
  onEditContact,
  onEditLeadStatus,
  forOffice = false,
  surveyComplete = false,
  canAddSite = true,
}: AccountHeaderProps) {
  const siteNumber = site?.siteNumber ?? ''
  const requestsId = useId()
  const facts: [string, ReactNode][] = [
    ['Rep', account.accountRep],
    [
      'Lead Status',
      site && onEditLeadStatus ? (
        <Link
          component="button"
          type="button"
          onClick={onEditLeadStatus}
          aria-label={`Lead Status: ${site.siteStatus}. Change it or see its history`}
          sx={{
            font: 'inherit',
            fontWeight: 'inherit',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.25,
            verticalAlign: 'baseline',
          }}
        >
          {site.siteStatus}
          <EditOutlined sx={{ fontSize: '1.1em' }} />
        </Link>
      ) : (
        (site?.siteStatus ?? '--')
      ),
    ],
    ['AHJ', ahj || '--'],
    ['Utility', site?.utility || '--'],
    ['Last Modified', formatDate(account.lastModified)],
  ]
  return (
    <Box
      component="header"
      sx={{
        ...accountCard,
        p: accountCardPadding,
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', columnGap: 1.25, rowGap: 0.5 }}>
          <Typography variant="h1">{account.name}</Typography>
          <StatusChip label={account.status} tone={account.status === 'Active' ? 'success' : 'neutral'} />
          {onEditContact && (
            <Tooltip title="Edit contact information">
              <IconButton aria-label="Edit contact information" size="small" onClick={onEditContact}>
                <EditOutlined fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Box>
        <Typography sx={{ color: 'st.soft', mt: 0.5, overflowWrap: 'anywhere' }}>
          {[account.email, account.phone].filter(Boolean).join(' · ')}
        </Typography>
        <Box
          component="dl"
          aria-label="Account facts"
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '4px 20px',
            m: 0,
            mt: 1.25,
            ...textStyle.small,
            color: 'text.secondary',
            '& > div': { display: 'flex', gap: 0.5 },
            '& dd': { m: 0, color: 'text.primary', fontWeight: 600 },
          }}
        >
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </Box>
      </Box>
      {picker}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 20px' }}>
        {/* The two "add" buttons stay side by side, and share the row on a phone. */}
        <Box
          role="group"
          aria-label="Add to the account"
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
          <Button
            size="small"
            variant="outlined"
            startIcon={<Add />}
            disabled={!canAddSite}
            onClick={() => onRequest('site')}
          >
            Add Site
          </Button>
        </Box>
        <Box
          role="group"
          aria-labelledby={requestsId}
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 1,
            pl: { sm: 2.5 },
            borderLeft: { sm: 1 },
            borderColor: { sm: 'divider' },
          }}
        >
          <Box
            id={requestsId}
            component="span"
            sx={{ ...textStyle.tiny, fontWeight: 600, color: 'text.secondary', mr: 0.5 }}
          >
            Requests
          </Box>
          {!forOffice && (
            <Button
              size="small"
              variant="outlined"
              disabled={!siteNumber}
              onClick={() => onRequest('design')}
            >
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
    </Box>
  )
}
