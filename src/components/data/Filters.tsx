import Box from '@mui/material/Box'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import type { DateRange } from './dateRange'

export interface SelectFilterProps<V extends string> {
  label: string
  value: V
  options: readonly { value: V; label: string }[]
  onChange: (value: V) => void
}

/** A labelled select beside a table's search box, e.g. Status: All / Active / Inactive. */
export function SelectFilter<V extends string>({ label, value, options, onChange }: SelectFilterProps<V>) {
  return (
    <TextField
      select
      size="small"
      label={label}
      value={value}
      onChange={(e) => onChange(e.target.value as V)}
      sx={{ minWidth: { xs: 130, sm: 160 } }}
    >
      {options.map((o) => (
        <MenuItem key={o.value} value={o.value}>
          {o.label}
        </MenuItem>
      ))}
    </TextField>
  )
}

/** "From" and "To" date inputs for filtering a table by date. */
export function DateRangeFilter({
  label,
  value,
  onChange,
}: {
  label: string
  value: DateRange
  onChange: (value: DateRange) => void
}) {
  return (
    <Box
      role="group"
      aria-label={label}
      // On phones the two dates stack when they don't fit side by side.
      sx={{
        display: 'flex',
        flexWrap: { xs: 'wrap', sm: 'nowrap' },
        gap: { xs: 1.5, sm: 1 },
        width: { xs: 1, sm: 'auto' },
      }}
    >
      {(['from', 'to'] as const).map((end) => (
        <TextField
          key={end}
          type="date"
          size="small"
          label={end === 'from' ? `${label} from` : 'To'}
          value={value[end]}
          onChange={(e) => onChange({ ...value, [end]: e.target.value })}
          slotProps={{ inputLabel: { shrink: true } }}
          sx={{ flex: { xs: '1 1 152px', sm: 'none' }, width: { sm: 152 } }}
        />
      ))}
    </Box>
  )
}
