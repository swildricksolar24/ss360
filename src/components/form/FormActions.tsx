import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import { layout } from '../../theme'
import { ActionBar } from './ActionBar'

export interface FormActionsProps {
  /** The one main action, e.g. "Submit Request". Submits the form unless `onPrimary` is set. */
  primaryLabel: string
  onPrimary?: () => void
  primaryDisabled?: boolean
  /** Shows a spinner on the main action and turns the buttons off while the form is being sent. */
  busy?: boolean
  /** Optional second action, e.g. "Save Draft". */
  secondaryLabel?: string
  onSecondary?: () => void
  /** Optional way out, e.g. "Cancel". */
  cancelLabel?: string
  onCancel?: () => void
  /** Why sending failed, shown right above the buttons. */
  error?: string
  /** Pin the bar to the bottom of the screen while the form scrolls. Default true. */
  sticky?: boolean
  /** The form the main action submits, for a bar that sits outside it (see ActionBarSlot). */
  formId?: string
  /**
   * "changes": the bar that shows once something is changed, in a darker green and as tall as the
   * side menus' bottom bar.
   */
  tone?: 'plain' | 'changes'
}

/**
 * The form's buttons, in one bar. Wide screens: Cancel on the left, Secondary then Primary on
 * the right. Phones: full-width stack with Primary on top. One primary per form.
 */
export function FormActions({
  primaryLabel,
  onPrimary,
  primaryDisabled,
  busy = false,
  secondaryLabel,
  onSecondary,
  cancelLabel,
  onCancel,
  error,
  sticky = true,
  formId,
  tone = 'plain',
}: FormActionsProps) {
  const changes = tone === 'changes'
  return (
    <ActionBar label="Form actions" sticky={sticky} tone={tone}>
      {error && (
        <Alert severity="error" sx={{ borderRadius: 0 }}>
          {error}
        </Alert>
      )}
      <Box
        sx={{
          // The changes bar spans its column, so Cancel and Save line up with the cards' contents above.
          maxWidth: changes ? 'none' : 'lg',
          mx: 'auto',
          px: { xs: 2, sm: 2.5 },
          py: changes ? { xs: 1.5, sm: 0 } : { xs: 1.5, sm: 2 },
          // The bar's line, less its border.
          minHeight: changes ? { sm: layout.changesBarHeight - 1 } : undefined,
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
            onClick={onCancel}
            disabled={busy}
            sx={[
              { mr: { sm: 'auto' } },
              // Its word, not its padding, in line with the labels above.
              changes && {
                ml: { sm: -1 },
                minWidth: 0,
                '&.Mui-disabled': { color: 'inherit', opacity: 0.6 },
              },
            ]}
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
            <Button variant="outlined" onClick={onSecondary} disabled={busy}>
              {secondaryLabel}
            </Button>
          )}
          <Button
            type={onPrimary ? 'button' : 'submit'}
            form={formId}
            variant="contained"
            disabled={primaryDisabled}
            loading={busy}
            onClick={onPrimary}
            // On the dark green bar, a white button.
            sx={
              changes
                ? {
                    bgcolor: 'st.onPrimary',
                    color: 'st.primary',
                    '&:hover': { bgcolor: 'st.onPrimary', opacity: 0.9 },
                    '&.Mui-focusVisible': { outlineColor: 'st.onPrimary' },
                  }
                : undefined
            }
          >
            {primaryLabel}
          </Button>
        </Box>
      </Box>
    </ActionBar>
  )
}
