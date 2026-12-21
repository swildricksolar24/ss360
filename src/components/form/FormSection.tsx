import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Typography from '@mui/material/Typography'
import { useId, type ReactNode } from 'react'
import { radius } from '../../theme'

export interface FormSectionProps {
  /** Short heading, e.g. "Customer". Rendered as an h2. */
  title: string
  /** One line saying what goes here or why. */
  description?: ReactNode
  /** Marks the whole section "(optional)", e.g. Attachments. */
  optional?: boolean
  /** Usually a <FieldGrid>. */
  children: ReactNode
}

/** A titled card that groups related fields. Sections stack inside <FormPage>. */
export function FormSection({ title, description, optional = false, children }: FormSectionProps) {
  const headingId = useId()
  return (
    <Card
      component="section"
      aria-labelledby={headingId}
      sx={{
        p: { xs: 2, sm: 3, md: 4 },
        borderRadius: `${radius.md}px`,
        display: 'flex',
        flexDirection: 'column',
        gap: 2.5,
      }}
    >
      <Box>
        <Typography id={headingId} variant="h2" component="h2">
          {optional ? `${title} ` : title}
          {optional && (
            <Box component="span" sx={{ color: 'text.secondary', fontWeight: 'fontWeightRegular' }}>
              (optional)
            </Box>
          )}
        </Typography>
        {description && (
          <Typography variant="body2" color="text.secondary">
            {description}
          </Typography>
        )}
      </Box>
      {children}
    </Card>
  )
}
