import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { useId, type FormEvent, type ReactNode } from 'react'
import { goToFirstError } from './firstError'

export interface FormPageProps {
  /** For an action bar that sits outside the form (see ActionBarSlot). */
  id?: string
  /** The page's one h1. */
  title: string
  /** Off when the page around the form already shows the h1, like Settings with its tabs. Default on. */
  showTitle?: boolean
  /** Small caps line above the title, e.g. the section name ("DESIGN REQUEST"). */
  overline?: string
  /** One line under the title about what the form is for. */
  description?: ReactNode
  /** Usually <FormSection> cards. */
  children: ReactNode
  /** Usually <FormActions>. It sticks to the bottom of the screen while the form scrolls. Left out while there's nothing to save. */
  actions?: ReactNode
  /** Takes the page's whole width, for a page whose other cards do. */
  fullWidth?: boolean
  /** Called on submit. The browser's own validation is off; check fields in here. Then the first error gets focus. */
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void
}

/**
 * The standard form page: title block, "Fields marked * are required", section cards, and a
 * sticky action bar. Every redesigned form uses it. See docs/design-decisions.md, "Form standard".
 */
export function FormPage({
  id,
  title,
  showTitle = true,
  overline,
  description,
  children,
  actions,
  fullWidth = false,
  onSubmit,
}: FormPageProps) {
  const titleId = useId()
  return (
    <Box
      component="form"
      id={id}
      noValidate
      aria-labelledby={showTitle ? titleId : undefined}
      aria-label={showTitle ? undefined : title}
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        onSubmit?.(event)
        goToFirstError(event.currentTarget)
      }}
      // Reaches the bottom of the page, where the action bar sits.
      sx={{
        display: 'flex',
        flexDirection: 'column',
        mb: actions ? 'calc(-1 * var(--page-pad-bottom, 0px))' : undefined,
      }}
    >
      <Box
        sx={{
          width: '100%',
          maxWidth: fullWidth ? undefined : 'lg',
          mx: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: { xs: 2, sm: 3 },
          pb: { xs: 2, sm: 3 },
        }}
      >
        {(overline || showTitle || description) && (
          <Box component="header">
            {overline && (
              <Typography variant="overline" component="p" color="textSecondary">
                {overline}
              </Typography>
            )}
            {showTitle && (
              <Typography id={titleId} variant="h1" component="h1">
                {title}
              </Typography>
            )}
            {description && (
              <Typography variant="body1" color="textSecondary">
                {description}
              </Typography>
            )}
          </Box>
        )}
        {children}
      </Box>
      {actions}
    </Box>
  )
}
