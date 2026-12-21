import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { useId, type FormEvent, type ReactNode } from 'react'

export interface FormPageProps {
  /** The page's one h1. */
  title: string
  /** Small caps line above the title, e.g. the section name ("DESIGN REQUEST"). */
  overline?: string
  /** One line under the title about what the form is for. */
  description?: ReactNode
  /** Usually <FormSection> cards. */
  children: ReactNode
  /** Usually <FormActions>. It sticks to the bottom of the screen while the form scrolls. */
  actions: ReactNode
  /** Called on submit. The browser's own validation is off; check fields in here. */
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void
}

/**
 * The standard form page: title block, "Fields marked * are required", section cards, and a
 * sticky action bar. Every redesigned form uses it. See docs/design-decisions.md, "Form standard".
 */
export function FormPage({ title, overline, description, children, actions, onSubmit }: FormPageProps) {
  const titleId = useId()
  return (
    <Box
      component="form"
      noValidate
      aria-labelledby={titleId}
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        onSubmit?.(event)
      }}
      sx={{ display: 'flex', flexDirection: 'column' }}
    >
      <Box
        sx={{
          width: '100%',
          maxWidth: 'lg',
          mx: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: { xs: 2, sm: 3 },
          pb: { xs: 2, sm: 3 },
        }}
      >
        <Box component="header">
          {overline && (
            <Typography variant="overline" component="p" color="text.secondary">
              {overline}
            </Typography>
          )}
          <Typography id={titleId} variant="h2" component="h1">
            {title}
          </Typography>
          {description && (
            <Typography variant="body1" color="text.secondary">
              {description}
            </Typography>
          )}
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Fields marked{' '}
            <Box component="span" sx={{ color: 'error.main' }}>
              *
            </Box>{' '}
            are required. Everything else is optional.
          </Typography>
        </Box>
        {children}
      </Box>
      {actions}
    </Box>
  )
}
