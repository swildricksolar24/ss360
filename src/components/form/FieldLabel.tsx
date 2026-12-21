import Box from '@mui/material/Box'

export interface FieldLabelProps {
  label: string
  required?: boolean
}

/**
 * The text of a field label. Required fields get a red asterisk from MUI (set `required` on
 * the control); optional fields get a gray "(optional)" here. So every label shows one or the other.
 */
export function FieldLabel({ label, required = false }: FieldLabelProps) {
  return (
    <>
      {required ? label : `${label} `}
      {!required && (
        <Box component="span" sx={{ color: 'text.secondary', fontWeight: 'fontWeightRegular' }}>
          (optional)
        </Box>
      )}
    </>
  )
}
