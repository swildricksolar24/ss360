import Box from '@mui/material/Box'
import FormControlLabel from '@mui/material/FormControlLabel'
import Switch from '@mui/material/Switch'
import type { ReactNode } from 'react'
import { spanSx, type FieldSpan } from '../../components/form/fieldLayout'

export interface AutoSelectProps {
  /** The field's name, for screen readers: "Auto Select Utility". */
  field: string
  on: boolean
  onChange: (on: boolean) => void
  span?: FieldSpan
  /** The field. Switch it off while Auto Select is on. */
  children: ReactNode
}

/**
 * Live's Auto Select beside a field that depends on the address: on, the field takes the best match
 * and follows the address; off, it's picked by hand. For a <FieldGrid>.
 */
export function AutoSelect({ field, on, onChange, span, children }: AutoSelectProps) {
  return (
    <Box
      sx={[
        spanSx(span),
        { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', columnGap: 1.5, alignItems: 'start' },
      ]}
    >
      {children}
      <FormControlLabel
        label="Auto Select"
        control={
          <Switch
            size="small"
            checked={on}
            onChange={(event) => onChange(event.target.checked)}
            slotProps={{ input: { 'aria-label': `Auto Select ${field}` } }}
          />
        }
        // Level with the input, under the field's label.
        sx={{ mt: 4.75, mr: 0, whiteSpace: 'nowrap' }}
      />
    </Box>
  )
}
