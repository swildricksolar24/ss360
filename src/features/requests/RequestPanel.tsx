import CloseIcon from '@mui/icons-material/Close'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import type { UseQueryResult } from '@tanstack/react-query'
import { useId } from 'react'
import { Link as RouterLink } from 'react-router'
import type { DesignRequestDetail } from '../../api/types'
import { QueryState, StatusChip } from '../../components/data'
import { accountPath, proposalPath } from '../../lib/paths'
import { layout, shadow } from '../../theme'
import { DesignRequestAnswers } from './DesignRequestWindow'

export interface RequestPanelProps {
  requestNumber: string
  query: UseQueryResult<DesignRequestDetail>
  onClose: () => void
  /** Over the account the request is for, so there's no way to its site: you're there. */
  onAccount?: boolean
}

/**
 * One of a dealer's requests, sliding in from the side over their Requests list or the account: what they sent, where
 * it stands, and a way to the site (and the proposal, once designed).
 */
export function RequestPanel({ requestNumber, query, onClose, onAccount = false }: RequestPanelProps) {
  const titleId = useId()
  const detail = query.data
  const toProposal = detail?.request.status === 'Completed' && detail.request.proposalNumber
  return (
    <Drawer
      anchor="right"
      open
      onClose={onClose}
      slotProps={{
        paper: {
          role: 'dialog',
          'aria-modal': true,
          'aria-labelledby': titleId,
          sx: {
            width: { xs: '100%', sm: layout.requestPanelWidth },
            boxShadow: shadow.panel,
            backgroundImage: 'none',
            bgcolor: 'background.default',
          },
        },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 1.5,
          px: { xs: 2, sm: 2.5 },
          py: 2,
          bgcolor: 'background.paper',
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography id={titleId} variant="h2">
              Design Request
            </Typography>
            <Typography color="textSecondary">
              {requestNumber}
              {detail && ` · ${detail.account.name}`}
            </Typography>
          </Box>
          {detail && <StatusChip label={detail.request.status} />}
          <IconButton aria-label="Close" onClick={onClose} edge="end" sx={{ mt: -0.5 }}>
            <CloseIcon />
          </IconButton>
        </Box>
        {detail && (!onAccount || toProposal) && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {!onAccount && (
              <Button
                variant="outlined"
                size="small"
                component={RouterLink}
                to={accountPath(detail.account.accountNumber, 'details', detail.site.siteNumber)}
              >
                Open Site
              </Button>
            )}
            {toProposal && (
              <Button
                variant="contained"
                size="small"
                component={RouterLink}
                to={proposalPath({
                  accountNumber: detail.account.accountNumber,
                  proposalNumber: toProposal,
                })}
              >
                View Proposal
              </Button>
            )}
          </Box>
        )}
      </Box>
      <Box
        sx={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 1.5,
          p: { xs: 1.5, sm: 2 },
          '& > *': { flexShrink: 0 },
        }}
      >
        <QueryState query={query} label="this request">
          {(loaded) => <DesignRequestAnswers detail={loaded} forDealer />}
        </QueryState>
      </Box>
    </Drawer>
  )
}
