export interface FieldLabelProps {
  label: string
  required?: boolean
}

/**
 * The text of a field label. Required fields get a red asterisk from MUI (set `required` on the
 * control); a field without one is optional, so it isn't marked "(optional)".
 */
export function FieldLabel({ label }: FieldLabelProps) {
  return <>{label}</>
}
