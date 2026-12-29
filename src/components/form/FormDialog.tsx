import CloseIcon from '@mui/icons-material/Close'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import Step from '@mui/material/Step'
import StepButton from '@mui/material/StepButton'
import Stepper from '@mui/material/Stepper'
import type { Theme } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { size as sizes } from '../../theme'
import { PageTabs, type PageTab } from '../data/PageTabs'
import { goToFirstError } from './firstError'
import { FormActions } from './FormActions'
import type { SendingState } from './useFormSending'

export interface FormDialogProps {
  title: string
  /** Who or what the form is for, under the title. */
  description?: ReactNode
  /** Usually <FormSection headingLevel={3}> cards. */
  children: ReactNode
  /** What the main button does, e.g. "Submit Request". */
  submitLabel: string
  /** Called on submit. The browser's own validation is off; check fields in here. */
  onSubmit: () => void
  /** Another way to send the form, e.g. "Add Site Later". Checks fields the same way. */
  secondary?: { label: string; onSubmit: () => void }
  onClose: () => void
  /** Something has been filled in, so closing asks first. */
  dirty?: boolean
  /** From useFormSending. Shows a spinner while sending, and an error with "Try again" if it fails. */
  state?: SendingState
  /** Shown above the buttons when sending fails. */
  failedMessage?: string
  /** Tabs under the title, for a form in parts. The window then keeps one height. */
  tabs?: { items: PageTab<string>[]; value: string; onChange: (value: string) => void }
  /**
   * Numbered steps under the title, for a form in a few short parts. Steps up to `reached` can be
   * picked; each one starts from the top.
   */
  steps?: { labels: readonly string[]; active: number; reached: number; onPick: (step: number) => void }
  /** 'sm' for a form of only a few fields. */
  size?: 'sm' | 'md'
  /** Things to do with the record besides saving the form, beside the title. */
  actions?: ReactNode
  /** Turn off when no field is required, to leave out the "* Indicates required field" line. */
  requiredNote?: boolean
}

/**
 * The form standard in a window, for forms the portal opens on top of a page. Same rules as
 * <FormPage>; the title and buttons stay in place while the fields scroll. Fills the screen on phones.
 */
export function FormDialog({
  title,
  description,
  children,
  submitLabel,
  onSubmit,
  secondary,
  onClose,
  dirty = false,
  state = 'ready',
  failedMessage = "Couldn't send the request. Check your connection and try again.",
  tabs,
  steps,
  size = 'md',
  requiredNote = true,
  actions,
}: FormDialogProps) {
  const busy = state === 'sending'
  const titleId = useId()
  const discardId = useId()
  const phone = useMediaQuery((theme: Theme) => theme.breakpoints.down('sm'))
  const [discarding, setDiscarding] = useState(false)
  const leaving = useRef(false)
  const body = useRef<HTMLDivElement>(null)
  // Each tab starts from the top.
  useEffect(() => {
    if (body.current) body.current.scrollTop = 0
  }, [tabs?.value, steps?.active])

  function tryClose() {
    if (busy) return
    if (dirty) setDiscarding(true)
    else onClose()
  }

  function sendWith(action: () => void) {
    if (busy) return
    action()
    goToFirstError(body.current)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    sendWith(onSubmit)
  }

  return (
    <>
      <Dialog
        open
        // A click outside is too easy to do by accident on a long form.
        onClose={(_, reason) => reason !== 'backdropClick' && tryClose()}
        aria-labelledby={titleId}
        fullWidth
        maxWidth={size}
        fullScreen={phone}
        slotProps={{ paper: { sx: tabs && !phone ? { height: sizes.tabbedDialog } : undefined } }}
      >
        <Box
          component="form"
          noValidate
          aria-labelledby={titleId}
          onSubmit={submit}
          sx={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 2,
              px: { xs: 2, sm: 3 },
              // A form in steps gets more room over its title and step line.
              py: steps ? { xs: 2, sm: 3 } : 2,
              // Same white as the button bar. In dark mode a dialog's own background is lighter.
              bgcolor: 'background.paper',
              borderBottom: 1,
              borderColor: 'divider',
            }}
          >
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography id={titleId} variant="h1" component="h2">
                {title}
              </Typography>
              {description && (
                <Typography variant="body1" color="textSecondary">
                  {description}
                </Typography>
              )}
              {requiredNote && (
                <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
                  <Box component="span" sx={{ color: 'error.main' }}>
                    *
                  </Box>{' '}
                  Indicates required field
                </Typography>
              )}
            </Box>
            {actions}
            <IconButton aria-label="Close" onClick={tryClose} disabled={busy} edge="end">
              <CloseIcon />
            </IconButton>
          </Box>
          {steps && (
            <Box
              sx={{
                bgcolor: 'background.paper',
                px: { xs: 2, sm: 3 },
                py: { xs: 1.5, sm: 2 },
                borderBottom: 1,
                borderColor: 'divider',
              }}
            >
              <Stepper
                nonLinear
                activeStep={steps.active}
                aria-label={`${title} steps`}
                sx={{ maxWidth: sizes.formStepsWidth, mx: 'auto', '& .MuiStepConnector-root': { mx: 1 } }}
              >
                {steps.labels.map((label, i) => (
                  <Step key={label} completed={i < steps.reached && i !== steps.active}>
                    <StepButton
                      onClick={() => steps.onPick(i)}
                      disabled={i > steps.reached || busy}
                      // Without it, the step's number runs into its name ("2Property").
                      aria-label={label}
                    >
                      {label}
                    </StepButton>
                  </Step>
                ))}
              </Stepper>
            </Box>
          )}
          {tabs && (
            <Box sx={{ bgcolor: 'background.paper', px: { xs: 0, sm: 1 } }}>
              <PageTabs label={title} tabs={tabs.items} value={tabs.value} onChange={tabs.onChange} />
            </Box>
          )}
          <Box
            ref={body}
            sx={{
              flex: 1,
              minHeight: 0,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
              p: { xs: 1.5, sm: 2 },
              bgcolor: 'background.default',
              // Cards keep their height and the list scrolls, instead of squeezing to fit.
              '& > *': { flexShrink: 0 },
            }}
          >
            {children}
          </Box>
          <FormActions
            // With two ways to send, "Try again" wouldn't say which one.
            primaryLabel={state === 'failed' && !secondary ? 'Try again' : submitLabel}
            secondaryLabel={secondary?.label}
            onSecondary={secondary && (() => sendWith(secondary.onSubmit))}
            busy={busy}
            error={state === 'failed' ? failedMessage : undefined}
            cancelLabel="Cancel"
            onCancel={tryClose}
            sticky={false}
          />
        </Box>
      </Dialog>

      <Dialog
        open={discarding}
        onClose={() => setDiscarding(false)}
        aria-labelledby={discardId}
        // The form closes after the question does. Closing both at once would lose the keyboard's place
        // on the page, instead of returning to the button that opened the form.
        slotProps={{ transition: { onExited: () => leaving.current && onClose() } }}
      >
        <DialogTitle id={discardId}>Discard this form?</DialogTitle>
        <DialogContent>
          <Typography>What you filled in won't be saved.</Typography>
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" onClick={() => setDiscarding(false)}>
            Keep editing
          </Button>
          <Button
            variant="contained"
            onClick={() => {
              leaving.current = true
              setDiscarding(false)
            }}
          >
            Discard
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
