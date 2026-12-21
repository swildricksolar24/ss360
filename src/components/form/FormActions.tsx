import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import type { Theme } from '@mui/material/styles'
import { color } from '../../theme'
import { focusRing, type SxPart } from './fieldLayout'

export interface FormActionsProps {
  /** The one main action, e.g. "Submit request". Submits the form unless `onPrimary` is set. */
  primaryLabel: string
  onPrimary?: () => void
  primaryDisabled?: boolean
  /** Optional second action, e.g. "Save draft". */
  secondaryLabel?: string
  onSecondary?: () => void
  /** Optional way out, e.g. "Cancel". */
  cancelLabel?: string
  onCancel?: () => void
  /** Pin the bar to the bottom of the screen while the form scrolls. Default true. */
  sticky?: boolean
}

const focusSx: SxPart = (theme: Theme) => ({ '&.Mui-focusVisible': focusRing(theme) })

/** ST Secondary button: Gray/200 with Gray/800 text (lighter fills in dark mode). */
const secondarySx: SxPart = (theme: Theme) => ({
  bgcolor: color.gray[200],
  color: color.gray[800],
  '&:hover': { bgcolor: color.gray[400] },
  ...theme.applyStyles('dark', {
    bgcolor: color.onDark.border,
    color: color.onDark.text,
    '&:hover': { bgcolor: color.onDark.divider },
  }),
})

/**
 * The form's buttons, in one bar. Wide screens: Cancel on the left, Secondary then Primary on
 * the right. Phones: full-width stack with Primary on top. One primary per form.
 */
export function FormActions({
  primaryLabel,
  onPrimary,
  primaryDisabled,
  secondaryLabel,
  onSecondary,
  cancelLabel,
  onCancel,
  sticky = true,
}: FormActionsProps) {
  return (
    <Box
      role="group"
      aria-label="Form actions"
      sx={(theme) => ({
        position: sticky ? 'sticky' : 'static',
        bottom: 0,
        zIndex: theme.zIndex.appBar,
        bgcolor: 'background.paper',
        borderTop: 1,
        borderColor: 'divider',
        px: { xs: 2, sm: 3 },
        py: { xs: 1.5, sm: 2 },
      })}
    >
      <Box
        sx={{
          maxWidth: 'lg',
          mx: 'auto',
          display: 'flex',
          flexDirection: { xs: 'column-reverse', sm: 'row' },
          alignItems: { sm: 'center' },
          gap: 1,
        }}
      >
        {cancelLabel && (
          <Button
            variant="text"
            color="inherit"
            size="large"
            onClick={onCancel}
            sx={[focusSx, { mr: { sm: 'auto' } }]}
          >
            {cancelLabel}
          </Button>
        )}
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column-reverse', sm: 'row' },
            gap: { xs: 1, sm: 1.5 },
            ml: { sm: 'auto' },
          }}
        >
          {secondaryLabel && (
            <Button
              variant="contained"
              size="large"
              disableElevation
              onClick={onSecondary}
              sx={[focusSx, secondarySx]}
            >
              {secondaryLabel}
            </Button>
          )}
          <Button
            type={onPrimary ? 'button' : 'submit'}
            variant="contained"
            size="large"
            disableElevation
            disabled={primaryDisabled}
            onClick={onPrimary}
            sx={focusSx}
          >
            {primaryLabel}
          </Button>
        </Box>
      </Box>
    </Box>
  )
}
