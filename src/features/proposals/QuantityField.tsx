import AddIcon from '@mui/icons-material/Add'
import RemoveIcon from '@mui/icons-material/Remove'
import IconButton from '@mui/material/IconButton'
import MuiTextField from '@mui/material/TextField'
import { size } from '../../theme'

/**
 * "How many", for something already named beside it: type it, or step it with − and +. Whole numbers only,
 * six digits like the live form.
 */
export function QuantityField(props: {
  /** What is counted, for screen readers. */
  of: string
  value: string
  onChange: (value: string) => void
  error?: string
}) {
  const { of, value, onChange } = props
  const count = Number(value) || 0
  return (
    <MuiTextField
      size="small"
      value={value}
      onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, 6))}
      error={Boolean(props.error)}
      helperText={props.error}
      slotProps={{
        htmlInput: { 'aria-label': `Quantity of ${of}`, inputMode: 'numeric' },
        input: {
          startAdornment: (
            <IconButton
              size="small"
              aria-label={`One less: ${of}`}
              // Taking it off altogether is Remove, or its check box.
              disabled={count <= 1}
              onClick={() => onChange(String(count - 1))}
            >
              <RemoveIcon fontSize="small" />
            </IconButton>
          ),
          endAdornment: (
            <IconButton
              size="small"
              aria-label={`One more: ${of}`}
              disabled={count >= 999999}
              onClick={() => onChange(String(count + 1))}
            >
              <AddIcon fontSize="small" />
            </IconButton>
          ),
        },
      }}
      sx={{
        width: size.quantity,
        '& .MuiInputBase-root': { px: 0.25, height: size.controlSmall },
        '& .MuiInputBase-input': { px: 0, textAlign: 'center' },
        '& .MuiFormHelperText-root': { mx: 0 },
      }}
    />
  )
}
