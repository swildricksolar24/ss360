import CheckIcon from '@mui/icons-material/Check'
import Button from '@mui/material/Button'
import { callToActionSx } from './callToAction'

/**
 * off = nothing to generate, or the plans are already there. missing = something required isn't filled in:
 * a click shows what. ready = the step to take now.
 */
export type GenerateState = 'off' | 'missing' | 'ready'

export interface GeneratePlansButtonProps {
  state: GenerateState
  busy: boolean
  onClick: () => void
  fullWidth?: boolean
}

/** Orange only when the plans can be generated. Gray before and after. */
export function GeneratePlansButton({ state, busy, onClick, fullWidth }: GeneratePlansButtonProps) {
  return (
    <Button
      variant="contained"
      fullWidth={fullWidth}
      startIcon={<CheckIcon />}
      disabled={state === 'off'}
      loading={busy}
      onClick={onClick}
      sx={
        state === 'ready'
          ? callToActionSx
          : {
              '&&:not(.Mui-disabled)': { bgcolor: 'action.disabledBackground', color: 'text.primary' },
              '&&:not(.Mui-disabled):hover': { bgcolor: 'action.focus' },
            }
      }
    >
      Generate Plans
    </Button>
  )
}
