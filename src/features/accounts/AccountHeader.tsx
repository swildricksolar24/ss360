import ArchitectureOutlined from '@mui/icons-material/ArchitectureOutlined'
import AssignmentOutlined from '@mui/icons-material/AssignmentOutlined'
import AssignmentTurnedInOutlined from '@mui/icons-material/AssignmentTurnedInOutlined'
import CreditScoreOutlined from '@mui/icons-material/CreditScoreOutlined'
import EditOutlined from '@mui/icons-material/EditOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Link from '@mui/material/Link'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router'
import type { Account, Site } from '../../api/types'
import { ActionsMenu, StatusChip, type MenuAction } from '../../components/data'
import { formatDate } from '../../lib/format'
import { newProposalPath } from '../../lib/paths'
import { textStyle } from '../../theme'
import { accountCard, accountCardPadding } from './accountCard'
import { RepButton } from './RepButton'

/** Why the site's buttons are switched off on an account with no site. */
const needsSite = 'Add a site first.'

/** A switched-off button says why on hover. Wrapped, since a switched-off button gets no hover. */
function WhyOff({ reason, children }: { reason?: string; children: ReactNode }) {
  if (!reason) return children
  return (
    <Tooltip title={reason} describeChild>
      <Box component="span" sx={{ display: 'flex', flex: { xs: '1 0 auto', sm: 'none' } }}>
        {children}
      </Box>
    </Tooltip>
  )
}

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
  /** Opens Edit Account. Left out for someone who can't. */
  onEditAccount?: () => void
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
  onEditAccount,
  onEditLeadStatus,
  forOffice = false,
  surveyComplete = false,
  canAddSite = true,
}: AccountHeaderProps) {
  const siteNumber = site?.siteNumber ?? ''
  const siteOnly = (does: string) => ({ disabled: !siteNumber, description: siteNumber ? does : needsSite })
  const requests: MenuAction[] = [
    // The office and the DRM don't send design requests.
    ...(forOffice
      ? []
      : [
          {
            label: 'Design Request',
            icon: <ArchitectureOutlined fontSize="small" />,
            ...siteOnly('Ask for a system design for this site.'),
            onSelect: () => onRequest('design'),
          },
        ]),
    {
      label: 'Survey Request',
      icon: <AssignmentOutlined fontSize="small" />,
      ...siteOnly('Book a survey of this site.'),
      onSelect: () => onRequest('survey'),
    },
    ...(surveyComplete
      ? [
          {
            label: 'Site Survey Complete',
            icon: <AssignmentTurnedInOutlined fontSize="small" />,
            ...siteOnly("Mark this site's survey done."),
            onSelect: () => onRequest('survey complete'),
          },
        ]
      : []),
    // It checks the customer, not a site, so it's there without one. Its form is still to be rebuilt.
    {
      label: 'STF Credit Check',
      icon: <CreditScoreOutlined fontSize="small" />,
      description: "Check the customer's credit.",
      onSelect: () => onNotBuilt('STF Credit Check'),
    },
  ]
  const facts: [string, ReactNode][] = [
    ['Rep', <RepButton key="rep" accountNumber={account.accountNumber} name={account.accountRep} />],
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
          {onEditAccount && (
            <Tooltip title="Edit account">
              <IconButton aria-label="Edit account" size="small" onClick={onEditAccount}>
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
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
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
          }}
        >
          {/* A proposal is for a site, so an account without one can't have a proposal yet: there, Add
              Site is the main button instead. */}
          <WhyOff reason={siteNumber ? undefined : needsSite}>
            <Button
              component={RouterLink}
              to={newProposalPath(account.accountNumber, siteNumber)}
              size="small"
              variant={siteNumber ? 'contained' : 'outlined'}
              disabled={!siteNumber}
            >
              Add Proposal
            </Button>
          </WhyOff>
          <WhyOff reason={canAddSite ? undefined : "Your role can't add a site."}>
            <Button
              size="small"
              variant={siteNumber ? 'outlined' : 'contained'}
              disabled={!canAddSite}
              onClick={() => onRequest('site')}
            >
              Add Site
            </Button>
          </WhyOff>
        </Box>
        {/* One menu in place of a row of buttons, so more can come without crowding. Its full name tells it
            apart from the "More" of a proposal or order further down the page. */}
        <ActionsMenu label="More" fullLabel="More for this account" size="small" actions={requests} />
      </Box>
    </Box>
  )
}
