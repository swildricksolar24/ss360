import Typography from '@mui/material/Typography'
import { useState } from 'react'
import type { DesignLocation } from '../../api/types'
import { FormDialog, TextField } from '../../components/form'
import { PinMap } from './PinMap'

export interface SetLocationDialogProps {
  /** Where it is now. */
  location: DesignLocation
  /** Keeps it on the proposal's form. It's saved with the rest. */
  onSave: (location: DesignLocation) => void
  onClose: () => void
}

/** Says where on the map the design goes. */
export function SetLocationDialog({ location, onSave, onClose }: SetLocationDialogProps) {
  const [value, setValue] = useState(location)
  const [tried, setTried] = useState(false)
  const address = value.address.trim()
  return (
    <FormDialog
      title="Set Location"
      submitLabel="Set Location"
      onSubmit={() => {
        setTried(true)
        if (address) onSave({ ...value, address })
      }}
      onClose={onClose}
      dirty={JSON.stringify(value) !== JSON.stringify(location)}
    >
      <TextField
        label="Address"
        required
        value={value.address}
        onChange={(event) => setValue({ ...value, address: event.target.value })}
        error={tried && !address ? 'Enter the address' : undefined}
      />
      <Typography color="textSecondary">
        Click the map where the panels go, or drag the pin. This is a blank stand-in for the portal's map.
      </Typography>
      <PinMap location={value} onMove={(to) => setValue({ ...value, ...to })} />
    </FormDialog>
  )
}
