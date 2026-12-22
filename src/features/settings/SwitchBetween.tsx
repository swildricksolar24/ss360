import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import type { ProjectKind } from '../../api/types'
import { size } from '../../theme'

export interface SwitchBetweenProps<V extends string> {
  label: string
  options: readonly { value: V; label: string }[]
  value: V
  onChange: (value: V) => void
}

/** Two buttons side by side that pick which set of settings is on screen. */
export function SwitchBetween<V extends string>({ label, options, value, onChange }: SwitchBetweenProps<V>) {
  return (
    <ToggleButtonGroup
      exclusive
      color="secondary"
      value={value}
      onChange={(_, next: V | null) => next && onChange(next)}
      aria-label={label}
      sx={{ alignSelf: 'flex-start', '& .MuiToggleButton-root': { minHeight: size.control, px: 2 } }}
    >
      {options.map((option) => (
        <ToggleButton key={option.value} value={option.value}>
          {option.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  )
}

const kinds = [
  { value: 'residential', label: 'Residential' },
  { value: 'commercial', label: 'Commercial' },
] as const

export function KindSwitch(props: { value: ProjectKind; onChange: (kind: ProjectKind) => void }) {
  return <SwitchBetween label="Project type" options={kinds} {...props} />
}
