import EditOutlined from '@mui/icons-material/EditOutlined'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { StatusChip } from '../../components/data'
import { textStyle } from '../../theme'
import { accountCard, accountCardPadding } from '../accounts/accountCard'
import { StickyCard } from '../accounts/StickyCard'

export interface ProposalHeaderProps {
  /** The page's h1. */
  title: string
  status?: string
  /** Changes the proposal's name. Left out when it can't change. */
  onEditName?: () => void
  /** Who and where it's for. */
  detail: string
  facts: [label: string, value: ReactNode][]
  actions?: ReactNode
}

/** The card at the top of a proposal's page, like the account's: what it is, who it's for and its facts. */
export function ProposalHeader({ title, status, onEditName, detail, facts, actions }: ProposalHeaderProps) {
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
            <Typography variant="h1">{title}</Typography>
            {status && <StatusChip label={status} />}
            {onEditName && (
              <Tooltip title="Edit Proposal Name">
                <IconButton aria-label="Edit Proposal Name" size="small" onClick={onEditName}>
                  <EditOutlined fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </Box>
          <Typography sx={{ color: 'st.soft', mt: 0.5, overflowWrap: 'anywhere' }}>{detail}</Typography>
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
      </Box>
    </StickyCard>
  )
}
