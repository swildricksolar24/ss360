import EditOutlined from '@mui/icons-material/EditOutlined'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Link from '@mui/material/Link'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import type { Account, Site } from '../../api/types'
import { InfoTip } from '../../components/data'
import { formatDate } from '../../lib/format'
import { textStyle } from '../../theme'
import { accountCard, accountCardPadding } from '../accounts/accountCard'
import { CustomerButton } from '../accounts/ContactButton'
import { RepButton } from '../accounts/RepButton'
import { StickyCard } from '../accounts/StickyCard'
import { proposalKinds, type ProposalKind } from './proposalKinds'

export interface ProposalHeaderProps {
  /** The page's h1: the proposal's name, or what stands in for it. */
  title: string
  /** Changes the proposal's name. Left out when it can't change. */
  onEditName?: () => void
  kind: ProposalKind
  /** Changes the type. Left out when it can't change. */
  onEditType?: () => void
  /** Why the type can't change, where that isn't plain to see. */
  typeNote?: string
  status: string
  account: Account
  site: Site
  /** Left out before it's saved. */
  lastModified?: string
  /** Beside the name. */
  actions?: ReactNode
  /** What can be done with the proposal, in a row under its facts, as in the account's card. */
  buttons?: ReactNode
}

/**
 * The card at the top of a proposal's page, like the account's: its name, then its facts. The number and
 * the site are in the menu beside it.
 */
export function ProposalHeader({
  title,
  onEditName,
  kind,
  onEditType,
  typeNote,
  status,
  account,
  site,
  lastModified,
  actions,
  buttons,
}: ProposalHeaderProps) {
  const type = proposalKinds.find((k) => k.value === kind)!.label
  const facts: [label: string, value: ReactNode][] = [
    [
      'Type',
      onEditType ? (
        <Link
          key="type"
          component="button"
          type="button"
          onClick={onEditType}
          aria-label={`Type: ${type}. Change it`}
          sx={{
            font: 'inherit',
            fontWeight: 'inherit',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.25,
            verticalAlign: 'baseline',
          }}
        >
          {type}
          <EditOutlined sx={{ fontSize: '1.1em' }} />
        </Link>
      ) : (
        <>
          {type}
          {typeNote && <InfoTip label="Why the type can't change">{typeNote}</InfoTip>}
        </>
      ),
    ],
    ['Proposal Status', status],
    ['Customer', <CustomerButton key="customer" account={account} />],
    ['Rep', <RepButton key="rep" accountNumber={account.accountNumber} name={account.accountRep} />],
    ['Utility', site.utility || '--'],
    ['Last Modified', lastModified ? formatDate(lastModified) : '--'],
  ]
  return (
    <StickyCard>
      <Box
        component="header"
        sx={{
          ...accountCard,
          p: accountCardPadding,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Box sx={{ minWidth: 0, flex: '1 1 320px' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', columnGap: 1.25, rowGap: 0.5 }}>
            <Typography variant="h1" sx={{ overflowWrap: 'anywhere' }}>
              {title}
            </Typography>
            {onEditName && (
              <Tooltip title="Edit Proposal Name">
                <IconButton aria-label="Edit Proposal Name" size="small" onClick={onEditName}>
                  <EditOutlined fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </Box>
          <Box
            component="dl"
            aria-label="Proposal facts"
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
        {actions && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>{actions}</Box>
        )}
        {buttons && (
          <Box
            role="group"
            aria-label="Proposal actions"
            sx={{ flexBasis: '100%', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}
          >
            {buttons}
          </Box>
        )}
      </Box>
    </StickyCard>
  )
}
