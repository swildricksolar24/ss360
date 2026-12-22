import MuiTextField from '@mui/material/TextField'
import { size } from '../../theme'

/** "How many", in a row that already names the item. Whole numbers only, six digits like the live form. */
export function QuantityField(props: {
  /** What is counted, for screen readers. */
  of: string
  value: string
  onChange: (value: string) => void
  error?: string
  disabled?: boolean
}) {
  return (
    <MuiTextField
      size="small"
      value={props.value}
      onChange={(event) => props.onChange(event.target.value.replace(/\D/g, '').slice(0, 6))}
      error={Boolean(props.error)}
      helperText={props.error}
      disabled={props.disabled}
      slotProps={{ htmlInput: { 'aria-label': `Quantity of ${props.of}`, inputMode: 'numeric' } }}
      sx={{ width: size.quantity, '& .MuiFormHelperText-root': { mx: 0 } }}
    />
  )
}
