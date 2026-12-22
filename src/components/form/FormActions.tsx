import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'

export interface FormActionsProps {
  /** The one main action, e.g. "Submit request". Submits the form unless `onPrimary` is set. */
  primaryLabel: string
  onPrimary?: () => void
  primaryDisabled?: boolean
  /** Shows a spinner on the main action and turns the buttons off while the form is being sent. */
  busy?: boolean
  /** Optional second action, e.g. "Save draft". */
  secondaryLabel?: string
  onSecondary?: () => void
  /** Optional way out, e.g. "Cancel". */
  cancelLabel?: string
  onCancel?: () => void
  /** Why sending failed, shown right above the buttons. */
  error?: string
  /** Pin the bar to the bottom of the screen while the form scrolls. Default true. */
  sticky?: boolean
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
}: FormActionsProps) {
  return (
    <Box
      role="group"
      aria-label="Form actions"
      sx={(theme) => ({
        position: sticky ? 'sticky' : 'static',
        // The page's own bottom padding (AppShell) would leave a gap under the bar.
        bottom: 'calc(-1 * var(--page-pad-bottom, 0px))',
        zIndex: theme.zIndex.appBar,
        bgcolor: 'background.paper',
        borderTop: 1,
        borderColor: 'divider',
      })}
    >
      {error && (
        <Alert severity="error" sx={{ borderRadius: 0 }}>
          {error}
        </Alert>
      )}
      <Box
        sx={{
          maxWidth: 'lg',
          mx: 'auto',
          px: { xs: 2, sm: 3 },
          py: { xs: 1.5, sm: 2 },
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
            sx={{ mr: { sm: 'auto' } }}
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
            variant="contained"
            disabled={primaryDisabled}
            loading={busy}
            onClick={onPrimary}
          >
            {primaryLabel}
          </Button>
        </Box>
      </Box>
    </Box>
  )
}
