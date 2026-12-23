import SearchIcon from '@mui/icons-material/Search'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControl from '@mui/material/FormControl'
import FormControlLabel from '@mui/material/FormControlLabel'
import FormHelperText from '@mui/material/FormHelperText'
import InputAdornment from '@mui/material/InputAdornment'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import MuiTextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useId, useState } from 'react'
import type { Account, PortalUser } from '../../api/types'
import { StatusChip } from '../../components/data'
import { FieldError } from '../../components/form/FieldError'
import { layout } from '../../theme'
import { AccountNames } from './AccountNames'
import { countAccounts } from './countAccounts'

/** The part of a users query this window needs. */
export interface UserList {
  data?: PortalUser[]
  isError: boolean
  refetch: () => unknown
}

export interface TransferDialogProps {
  accounts: Account[]
  users: UserList
  /** Moves the accounts. The window stays open with an error if this fails. */
  onConfirm: (accounts: Account[], user: PortalUser) => Promise<void>
  onClose: () => void
}

/** Moves the checked accounts to another user, picked from a searchable list. */
export function TransferDialog({ accounts, users, onConfirm, onClose }: TransferDialogProps) {
  const [query, setQuery] = useState('')
  const [userId, setUserId] = useState('')
  const [missing, setMissing] = useState(false)
  const [state, setState] = useState<'ready' | 'saving' | 'failed'>('ready')
  const titleId = useId()
  const errorId = useId()
  const saving = state === 'saving'

  // When every account has the same rep, there's no point offering that person.
  const reps = new Set(accounts.map((a) => a.accountRep))
  const candidates = (users.data ?? []).filter((u) => reps.size > 1 || !reps.has(u.name))
  const needle = query.trim().toLowerCase()
  // The picked user stays in the list whatever the search says, so it's always clear who it is.
  const shown = candidates.filter(
    (u) => u.id === userId || `${u.name} ${u.role}`.toLowerCase().includes(needle),
  )

  async function confirm() {
    const user = candidates.find((u) => u.id === userId)
    if (!user) {
      setMissing(true)
      return
    }
    setState('saving')
    try {
      await onConfirm(accounts, user)
    } catch {
      setState('failed')
    }
  }

  return (
    <Dialog open onClose={() => !saving && onClose()} aria-labelledby={titleId} fullWidth maxWidth="sm">
      <DialogTitle id={titleId}>Transfer {countAccounts(accounts.length)}</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <AccountNames accounts={accounts} />
        {users.isError ? (
          <Alert
            severity="error"
            action={
              <Button color="inherit" onClick={() => void users.refetch()}>
                Try again
              </Button>
            }
          >
            Couldn't load the users.
          </Alert>
        ) : !users.data ? (
          <Box role="status" sx={{ display: 'grid', placeItems: 'center', height: layout.pickListHeight }}>
            <CircularProgress color="secondary" aria-label="Loading users" />
          </Box>
        ) : (
          <FormControl error={missing} disabled={saving} sx={{ gap: 1 }}>
            <Typography component="h3" variant="subtitle2" id={`${titleId}-to`}>
              Transfer to
            </Typography>
            <MuiTextField
              size="small"
              type="search"
              placeholder="Search name or role"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              slotProps={{
                htmlInput: { 'aria-label': 'Search users' },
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
              aria-describedby={missing ? errorId : undefined}
              value={userId}
              onChange={(e) => {
                setUserId(e.target.value)
                setMissing(false)
              }}
              // A set height, so the window doesn't jump while searching.
              sx={{
                height: layout.pickListHeight,
                overflowY: 'auto',
                flexWrap: 'nowrap',
                border: 1,
                borderColor: missing ? 'error.main' : 'divider',
                borderRadius: 1,
              }}
            >
              {shown.map((u) => (
                <FormControlLabel
                  key={u.id}
                  value={u.id}
                  disabled={u.status !== 'Active' || saving}
                  control={<Radio size="small" color="secondary" />}
                  disableTypography
                  label={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flex: 1, minWidth: 0 }}>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant="subtitle2">{u.name}</Typography>
                        <Typography variant="body2" color="textSecondary">
                          {u.role}
                        </Typography>
                      </Box>
                      <StatusChip label={u.status} />
                    </Box>
                  }
                  sx={{ m: 0, pl: 0.5, pr: 1.5, py: 0.75, borderBottom: 1, borderColor: 'divider' }}
                />
              ))}
              {shown.length === 0 && (
                <Typography color="textSecondary" sx={{ m: 'auto' }}>
                  No users found
                </Typography>
              )}
            </RadioGroup>
            {missing && (
              <FormHelperText id={errorId} role="alert" sx={{ m: 0 }}>
                <FieldError>Please select a user</FieldError>
              </FormHelperText>
            )}
          </FormControl>
        )}
        {state === 'failed' && (
          <Alert severity="error">Couldn't transfer the accounts. Check your connection and try again.</Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button variant="contained" onClick={() => void confirm()} loading={saving} disabled={!users.data}>
          {state === 'failed' ? 'Try again' : 'Transfer'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
