import CloseIcon from '@mui/icons-material/Close'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import type { Theme } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useId, useState } from 'react'
import type { ChatPerson } from '../../api/types'
import { DataTable, useSelectFilters, type Column } from '../../components/data'

const columns: Column<ChatPerson>[] = [
  { id: 'name', label: 'Name', width: 240, render: (p) => p.name, sortValue: (p) => p.name },
  { id: 'role', label: 'Role', width: 180, render: (p) => p.role, sortValue: (p) => p.role },
  {
    id: 'company',
    label: 'Sales Organization',
    width: 240,
    render: (p) => p.company,
    sortValue: (p) => p.company,
  },
]

export interface ContactPickerProps {
  people: ChatPerson[]
  /** Ids of those already picked. */
  picked: readonly string[]
  onPick: (ids: string[]) => void
  onClose: () => void
}

/** Live's "Select Contacts": who gets a message to several people. */
export function ContactPicker({ people, picked, onPick, onClose }: ContactPickerProps) {
  const titleId = useId()
  const phone = useMediaQuery((theme: Theme) => theme.breakpoints.down('sm'))
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set(picked))
  const picks = useSelectFilters(people, [
    { label: 'Role', value: (p) => p.role },
    { label: 'Sales Organization', value: (p) => p.company },
  ])
  return (
    <Dialog open onClose={onClose} aria-labelledby={titleId} fullWidth maxWidth="md" fullScreen={phone}>
      <Box sx={{ display: 'flex', alignItems: 'center', pr: 2 }}>
        <DialogTitle id={titleId} sx={{ flex: 1 }}>
          Select Contacts
        </DialogTitle>
        <IconButton aria-label="Close" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </Box>
      <DialogContent>
        <DataTable
          label="Contacts"
          columns={columns}
          rows={picks.rows}
          allRows={people}
          getRowId={(p) => p.id}
          rowLabel={(p) => p.name}
          searchText={(p) => `${p.name} ${p.role} ${p.company}`}
          shortSearch
          initialSort={{ columnId: 'name', direction: 'asc' }}
          filters={picks.filters}
          filtersActive={picks.active}
          onClearFilters={picks.clear}
          clearKeepsChecks
          selected={ticked}
          onSelectedChange={setTicked}
          emptyText="No contacts match."
        />
      </DialogContent>
      <DialogActions>
        <Typography role="status" sx={{ flex: 1 }}>
          Contacts Selected: {ticked.size}
        </Typography>
        <Button variant="contained" disabled={!ticked.size} onClick={() => onPick([...ticked])}>
          Create Message
        </Button>
      </DialogActions>
    </Dialog>
  )
}
