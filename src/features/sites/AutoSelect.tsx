import Box from '@mui/material/Box'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import type { Utility } from '../../api/types'
import { InfoTip } from '../../components/data'

export interface AutoCheckProps {
  /** What it reads, e.g. "Auto Select" or "Auto Calculate". */
  text: string
  /** What it's for, for screen readers, e.g. "Utility". Read after `text`. Left out when that says it already. */
  field?: string
  on: boolean
  onChange: (on: boolean) => void
  /** What it does, from the info icon beside it (hover, focus or click). */
  tip: string
}

/**
 * The one way to have a field filled in for you, everywhere it's offered: a small checkbox at the
 * right end of the field's label line. Ticked (and green), the field is filled in and kept up to
 * date; picking or typing a value yourself unticks it; ticking it again fills it in again.
 */
export function AutoCheck({ text, field, on, onChange, tip }: AutoCheckProps) {
  const name = field ? `${text} ${field}` : text
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
      <FormControlLabel
        label={text}
        control={
          <Checkbox
            size="small"
            checked={on}
            onChange={(event) => onChange(event.target.checked)}
            slotProps={{ input: { 'aria-label': name } }}
            sx={{ p: 0.25, mr: 0.5 }}
          />
        }
        sx={{
          m: 0,
          whiteSpace: 'nowrap',
          '& .MuiFormControlLabel-label': {
            typography: 'subtitle2',
            color: on ? 'st.accent' : 'text.secondary',
          },
        }}
      />
      {/* What it does lives here only: on hover, on keyboard focus, or held open by a click. */}
      <InfoTip label={field ? `About ${text} on ${field}` : `About ${text}`}>
        <Box component="span" sx={{ display: 'block', fontWeight: 600 }}>
          {text}
        </Box>
        {tip}
      </InfoTip>
    </Box>
  )
}

/** Auto Calculate's info text, with the rate it uses once the utility is known. */
export function autoCalculateTip(utility: Utility | undefined) {
  const what = 'Fills in the bill from the kWh, or the kWh from the bill'
  const when = 'Applies when usage is entered as Monthly or Annual.'
  return utility
    ? `${what}, at ${utility.name}'s average rate of $${utility.pricePerKwh.toFixed(2)} per kWh. ${when}`
    : `${what}, at the utility company's average rate. Pick the utility company first. ${when}`
}
