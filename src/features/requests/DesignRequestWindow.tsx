import CloseIcon from '@mui/icons-material/Close'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import IconButton from '@mui/material/IconButton'
import type { Theme } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { UseQueryResult } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { Link as RouterLink } from 'react-router'
import type { DesignRequestDetail } from '../../api/types'
import { HistoryTable, PageTabs, QueryState, StatusChip } from '../../components/data'
import { FormSection } from '../../components/form'
import { formatDateTime } from '../../lib/format'
import { proposalPath } from '../../lib/paths'
import { size } from '../../theme'
import { FactGrid } from '../orders/FactGrid'

export interface DesignRequestWindowProps {
  requestNumber: string
  query: UseQueryResult<DesignRequestDetail>
  onStart: () => void
  onCancelRequest: () => void
  onClose: () => void
}

const listed = (names: string[]) => names.join(', ') || '--'
const amount = (n: number | null, unit = '') => (n === null ? '--' : `${n}${unit}`)

/** What a dealer asked the design team for, to read, and what has happened to it since. */
export function DesignRequestWindow({
  requestNumber,
  query,
  onStart,
  onCancelRequest,
  onClose,
}: DesignRequestWindowProps) {
  const titleId = useId()
  const [tab, setTab] = useState<'request' | 'history'>('request')
  const phone = useMediaQuery((theme: Theme) => theme.breakpoints.down('sm'))
  const { request, account } = query.data ?? {}
  return (
    <Dialog
      open
      onClose={onClose}
      aria-labelledby={titleId}
      fullWidth
      maxWidth="md"
      fullScreen={phone}
      slotProps={{ paper: { sx: phone ? undefined : { height: size.tabbedDialog } } }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 1.5,
          px: { xs: 2, sm: 2.5 },
          py: 2,
          bgcolor: 'background.paper',
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography id={titleId} variant="h1" component="h2">
            Proposal Design Request
          </Typography>
          <Typography color="textSecondary">{requestNumber}</Typography>
        </Box>
        <IconButton aria-label="Close" onClick={onClose} edge="end">
          <CloseIcon />
        </IconButton>
      </Box>
      <Box sx={{ bgcolor: 'background.paper', px: { xs: 0, sm: 1 } }}>
        <PageTabs
          label="Proposal Design Request"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'request', label: 'Design Request' },
            { value: 'history', label: 'History' },
          ]}
        />
      </Box>
      <Box
        // Each tab starts from the top.
        key={tab}
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 1.5,
          p: { xs: 1.5, sm: 2 },
          bgcolor: 'background.default',
          '& > *': { flexShrink: 0 },
        }}
      >
        <QueryState query={query} label="this request">
          {(detail) =>
            tab === 'request' ? (
              <DesignRequestAnswers detail={detail} />
            ) : (
              <FormSection title="History" headingLevel={3}>
                <HistoryTable label="History" events={detail.history} />
              </FormSection>
            )
          }
        </QueryState>
      </Box>
      {request && account && (
        <DialogActions sx={{ borderTop: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
          {!request.completedOn && (
            <Button variant="outlined" onClick={onCancelRequest}>
              Cancel Request
            </Button>
          )}
          {request.status === 'New' && (
            <Button variant="contained" onClick={onStart}>
              Start Design
            </Button>
          )}
          {request.status === 'Completed' && request.proposalNumber && (
            <Button
              variant="contained"
              component={RouterLink}
              to={proposalPath({
                accountNumber: account.accountNumber,
                proposalNumber: request.proposalNumber,
              })}
            >
              View Proposal
            </Button>
          )}
          {request.completedOn && (
            <Button variant="outlined" onClick={onClose}>
              Close
            </Button>
          )}
        </DialogActions>
      )}
    </Dialog>
  )
}

/**
 * What was asked for, card by card. `forDealer` leaves out the dealer's own details, which the dealer
 * knows; the office sees them.
 */
export function DesignRequestAnswers({
  detail,
  forDealer = false,
}: {
  detail: DesignRequestDetail
  forDealer?: boolean
}) {
  const { request, account, site, dealer, drm, rep, form } = detail
  const solar = form.system !== 'Battery Only'
  const battery = form.system !== 'Solar Only'
  const status = <StatusChip label={request.status} />
  return (
    <>
      <FormSection title="Request Information" headingLevel={3}>
        <FactGrid
          label="Request Information"
          facts={[
            ['Request Number', request.requestNumber],
            ['Request Type', request.type],
            ['Proposal Number', request.proposalNumber ?? '--'],
            ['Status', status],
            ['Requested On', formatDateTime(request.requestedOn)],
            ['Designer', request.designer ?? 'Unassigned'],
          ]}
        />
      </FormSection>
      {!forDealer && (
        <FormSection title="Dealer Information" headingLevel={3}>
          <FactGrid
            label="Dealer Information"
            facts={[
              ['Dealer', dealer],
              ['DRM', drm],
              ['Account Rep', request.accountRep],
              ['Phone', rep?.phone ?? '--'],
              ['Email', rep?.email ?? '--'],
            ]}
          />
        </FormSection>
      )}
      <FormSection title="Customer Information" headingLevel={3}>
        <FactGrid
          label="Customer Information"
          facts={[
            ['Name', account.name],
            ['Account #', account.accountNumber],
            ['Phone', account.phone || '--'],
            ['Email', account.email],
            ['Site #', site.siteNumber],
            ['Site Type', site.type],
            ['Address', site.address],
          ]}
        />
      </FormSection>
      <FormSection title="Request Form" headingLevel={3}>
        <FactGrid
          label="Request Form"
          facts={[
            ['Proposal Type', form.system],
            ...(solar
              ? ([
                  ['Panel', listed(form.panels)],
                  ['Panel Qty', amount(form.panelQty)],
                  ['Desired Offset', amount(form.desiredOffset, '%')],
                  ['Inverter', listed(form.inverters)],
                ] satisfies [string, string][])
              : []),
            ...(battery
              ? ([
                  ['Battery', listed(form.batteries)],
                  ['Battery Qty', amount(form.batteryQty)],
                  ['Expansion Pack Qty', amount(form.expansionPackQty)],
                  ['Battery Location', listed(form.batteryLocations)],
                ] satisfies [string, string][])
              : []),
            ['Main Service Panel (MSP) Rating', `${form.mainService.serviceRating} A`],
            ['Main Breaker', `${form.mainService.mainBreaker} A`],
            ['Busbar Rating', `${form.mainService.busbarRating} A`],
          ]}
        />
      </FormSection>
      <FormSection title="Additional Notes" headingLevel={3}>
        <Typography sx={{ whiteSpace: 'pre-line' }} color={form.notes ? undefined : 'textSecondary'}>
          {form.notes || 'No notes.'}
        </Typography>
        {form.attachments.length > 0 && (
          <Typography sx={{ mt: 1 }}>Attachments: {form.attachments.join(', ')}</Typography>
        )}
      </FormSection>
    </>
  )
}
