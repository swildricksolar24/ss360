import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Typography from '@mui/material/Typography'
import { useId, type ReactNode } from 'react'

export interface FormSectionProps {
  /** Short heading, e.g. "Customer". Rendered as an h2 by default. */
  title: string
  /** One line saying what goes here or why. */
  description?: ReactNode
  /** Marks the whole section "(optional)", e.g. Attachments. */
  optional?: boolean
  /** 2 on a page. 3 in a <FormDialog>, whose title is the h2. */
  headingLevel?: 2 | 3
  /** Beside the title, e.g. an edit button. */
  action?: ReactNode
  /** Usually a <FieldGrid>. */
  children: ReactNode
}

/** A titled card that groups related fields. Sections stack inside <FormPage>. */
export function FormSection({
  title,
  description,
  optional = false,
  headingLevel = 2,
  action,
  children,
}: FormSectionProps) {
  const headingId = useId()
  return (
    <Card
      component="section"
      aria-labelledby={headingId}
      sx={{
        p: { xs: 2, sm: 3, md: 4 },
        display: 'flex',
        flexDirection: 'column',
        gap: 2.5,
      }}
    >
      <Box sx={{ position: action ? 'relative' : undefined, pr: action ? 5 : undefined }}>
        <Typography id={headingId} variant="h2" component={`h${headingLevel}`}>
          {optional ? `${title} ` : title}
          {optional && (
            <Box component="span" sx={{ color: 'text.secondary', fontWeight: 'fontWeightMedium' }}>
              (optional)
            </Box>
          )}
        </Typography>
        {description && (
          <Typography variant="body2" color="textSecondary">
            {description}
          </Typography>
        )}
        {/* Level with the title without making it any taller. */}
        {action && <Box sx={{ position: 'absolute', top: -6, right: 0 }}>{action}</Box>}
      </Box>
      {children}
    </Card>
  )
}
