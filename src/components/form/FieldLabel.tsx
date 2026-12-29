import Box from '@mui/material/Box'
import { use, type ReactNode } from 'react'
import { OptionalMarks } from './optionalMarks'

export interface FieldLabelProps {
  label: string
  required?: boolean
}

/**
 * The text of a field label. Required fields get a red asterisk from MUI (set `required` on
 * the control); optional fields get a muted "(optional)" here. So every label shows one or the other,
 * unless it sits inside `NoOptionalMarks`.
 */
export function FieldLabel({ label, required = false }: FieldLabelProps) {
  const marked = use(OptionalMarks) && !required
  return (
    <>
      {marked ? `${label} ` : label}
      {marked && (
        <Box component="span" sx={{ color: 'text.secondary', fontWeight: 'fontWeightMedium' }}>
          (optional)
        </Box>
      )}
    </>
  )
}

/** Fields inside don't say "(optional)": no red asterisk means optional. */
export function NoOptionalMarks({ children }: { children: ReactNode }) {
  return <OptionalMarks value={false}>{children}</OptionalMarks>
}
