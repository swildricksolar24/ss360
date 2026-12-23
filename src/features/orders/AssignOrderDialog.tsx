import SearchIcon from '@mui/icons-material/Search'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControlLabel from '@mui/material/FormControlLabel'
import InputAdornment from '@mui/material/InputAdornment'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import MuiTextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import type { UseQueryResult } from '@tanstack/react-query'
import { useId, useState } from 'react'
import type { Order, OrderAssignment, Processor } from '../../api/types'
import { ConfirmDialog, PlainTable, QueryState } from '../../components/data'
import { formatDateTime } from '../../lib/format'
import { layout } from '../../theme'

export interface AssignOrderDialogProps {
  orders: Order[]
  processors: UseQueryResult<Processor[]>
  /** Who had the order before. Only for one order at a time. */
  history?: UseQueryResult<OrderAssignment[]>
  /** To the processor picked, or without one to whoever is signed in. */
  onAssign: (processor?: Processor) => Promise<unknown>
  onClose: () => void
}

/** Gives one or several orders to someone in the office. Assigning them to yourself asks first, as on live. */
export function AssignOrderDialog({
  orders,
  processors,
  history,
  onAssign,
  onClose,
}: AssignOrderDialogProps) {
  const [query, setQuery] = useState('')
  const [pickedId, setPickedId] = useState('')
  const [historyShown, setHistoryShown] = useState(false)
  const [toMe, setToMe] = useState(false)
  const [state, setState] = useState<'ready' | 'saving' | 'failed'>('ready')
  const titleId = useId()
  const saving = state === 'saving'
  const many = orders.length > 1
  const needle = query.trim().toLowerCase()

  async function assign(processor: Processor) {
    setState('saving')
    try {
      await onAssign(processor)
      onClose()
    } catch {
      setState('failed')
    }
  }

  return (
    <>
      <Dialog open onClose={() => !saving && onClose()} aria-labelledby={titleId} fullWidth maxWidth="sm">
        <DialogTitle id={titleId}>
          {many ? `Assign ${orders.length} Orders` : `Assign Order ${orders[0].proposalNumber}`}
        </DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <QueryState query={processors} label="the processors">
            {(all) => {
              const shown = all
                .filter((p) => p.id === pickedId || p.name.toLowerCase().includes(needle))
                .toSorted((a, b) => a.name.localeCompare(b.name))
              return (
                <>
                  <Typography component="h3" variant="subtitle2" id={`${titleId}-to`}>
                    Select a User to Assign {many ? 'Orders' : 'Order'} To
                  </Typography>
                  <MuiTextField
                    size="small"
                    type="search"
                    placeholder="Search User"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    slotProps={{
                      htmlInput: { 'aria-label': 'Search User' },
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <SearchIcon fontSize="small" />
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                  <RadioGroup
                    aria-labelledby={`${titleId}-to`}
                    value={pickedId}
                    onChange={(e) => setPickedId(e.target.value)}
                    // A set height, so the window doesn't jump while searching.
                    sx={{
                      height: layout.pickListHeight,
                      overflowY: 'auto',
                      flexWrap: 'nowrap',
                      border: 1,
                      borderColor: 'divider',
                      borderRadius: 1,
                    }}
                  >
                    {shown.map((p) => (
                      <FormControlLabel
                        key={p.id}
                        value={p.id}
                        label={p.name}
                        disabled={saving}
                        control={<Radio size="small" color="secondary" />}
                        sx={{ m: 0, pl: 0.5, pr: 1.5, py: 0.25, borderBottom: 1, borderColor: 'divider' }}
                      />
                    ))}
                    {shown.length === 0 && (
                      <Typography color="textSecondary" sx={{ m: 'auto' }}>
                        No data found
                      </Typography>
                    )}
                  </RadioGroup>
                  {history && (
                    <Box sx={{ display: 'grid', gap: 1, justifyItems: 'start' }}>
                      <Button
                        size="small"
                        aria-expanded={historyShown}
                        onClick={() => setHistoryShown(!historyShown)}
                      >
                        {historyShown ? 'Hide History' : 'View History'}
                      </Button>
                      {historyShown && (
                        <Box sx={{ width: 1 }}>
                          <Typography component="h3" variant="subtitle2" sx={{ mb: 0.5 }}>
                            Order Processor Assignment History
                          </Typography>
                          <QueryState query={history} label="the history">
                            {(assignments) => (
                              <PlainTable
                                label="Order Processor Assignment History"
                                rows={assignments.toReversed()}
                                getRowId={(_, i) => String(i)}
                                emptyText="No data found"
                                columns={[
                                  { label: 'Assigned To', render: (a) => a.to },
                                  {
                                    label: 'Assigned Date',
                                    noWrap: true,
                                    render: (a) => formatDateTime(a.on),
                                  },
                                  { label: 'Assigned By', render: (a) => a.by },
                                ]}
                              />
                            )}
                          </QueryState>
                        </Box>
                      )}
                    </Box>
                  )}
                </>
              )
            }}
          </QueryState>
          {state === 'failed' && (
            <Alert severity="error">
              Couldn't assign {many ? 'the orders' : 'the order'}. Check your connection and try again.
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ flexWrap: 'wrap', rowGap: 1 }}>
          <Button variant="outlined" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button variant="outlined" onClick={() => setToMe(true)} disabled={saving}>
            Assign to Me
          </Button>
          <Button
            variant="contained"
            loading={saving}
            disabled={!pickedId}
            onClick={() => void assign(processors.data!.find((p) => p.id === pickedId)!)}
          >
            {state === 'failed' ? 'Try again' : 'Assign'}
          </Button>
        </DialogActions>
      </Dialog>
      {toMe && (
        <ConfirmDialog
          title="Confirm Self-Assignment"
          confirmLabel="Yes, Assign to Me"
          closeLabel="No"
          failedMessage={`Couldn't assign the order${many ? 's' : ''}. Check your connection and try again.`}
          onConfirm={async () => {
            await onAssign()
            onClose()
          }}
          onClose={() => setToMe(false)}
        >
          <Typography>
            Are you sure you want to assign {many ? `these ${orders.length} orders` : 'this order'} to
            yourself?
          </Typography>
        </ConfirmDialog>
      )}
    </>
  )
}
