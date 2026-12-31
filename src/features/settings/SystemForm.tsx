import Box from '@mui/material/Box'
import { useState } from 'react'
import type { ProjectKind, SystemChoices, SystemSettings } from '../../api/types'
import { EquipmentSections, MarkupSection, UseDefaultsCheckbox } from './DefaultsFields'
import { SettingsForm } from './SettingsForm'
import { KindSwitch, SwitchBetween } from './SwitchBetween'
import { fromForm, systemProblems, toForm, type DefaultsForm, type Scope } from './systemDefaults'
import { useSettingsForm } from './useSettingsForm'

const scopes = [
  { value: 'own', label: 'Settings' },
  { value: 'newUser', label: 'New User Default' },
] as const

export interface SystemFormProps {
  settings: SystemSettings
  standard: SystemSettings
  choices: SystemChoices
  onSave: (settings: SystemSettings) => Promise<void>
}

/**
 * Settings → System: what new proposals start with. There are four sets, as on the live portal: the
 * dealer's own and a new user's, each for residential and commercial.
 */
export function SystemForm({ settings, standard, choices, onSave }: SystemFormProps) {
  const [scope, setScope] = useState<Scope>('own')
  const [kind, setKind] = useState<ProjectKind>('residential')
  const form = useSettingsForm({
    saved: toForm(settings),
    check: systemProblems,
    // A problem can be in a set that isn't on screen.
    onProblems: (found) => {
      const places = Object.keys(found)
      if (places.some((place) => place.startsWith(`${scope}.${kind}.`))) return
      const [badScope, badKind] = places[0].split('.')
      setScope(badScope as Scope)
      setKind(badKind as ProjectKind)
    },
    onSave: (values) => onSave(fromForm(values)),
  })
  const set = form.values[scope][kind]
  const place = (field: string) => `${scope}.${kind}.${field}`

  const change = (update: Partial<DefaultsForm>) =>
    form.change(
      (v) => ({ ...v, [scope]: { ...v[scope], [kind]: { ...v[scope][kind], ...update } } }),
      ...Object.keys(update).map(place),
    )

  return (
    <SettingsForm title="System" form={form} standard={toForm(standard)}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, justifyContent: 'space-between' }}>
        <SwitchBetween label="Whose defaults" options={scopes} value={scope} onChange={setScope} />
        <KindSwitch value={kind} onChange={setKind} />
      </Box>

      <MarkupSection set={set} onChange={change} problem={(field) => form.problems[place(field)]}>
        <UseDefaultsCheckbox set={set} onChange={change} />
      </MarkupSection>
      <EquipmentSections set={set} onChange={change} choices={choices} />
    </SettingsForm>
  )
}
