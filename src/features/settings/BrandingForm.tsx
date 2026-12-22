import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import FormHelperText from '@mui/material/FormHelperText'
import { useId, useState } from 'react'
import type { ProjectKind, ProposalBranding, SavedPick } from '../../api/types'
import { FieldError, FormSection, ImageButton, ImageField, TextField } from '../../components/form'
import { size } from '../../theme'
import { BackgroundPicture, ProposalCover } from './ProposalCover'
import { SettingsForm } from './SettingsForm'
import { KindSwitch } from './SwitchBetween'
import { TilePicker } from './TilePicker'
import { useSettingsForm } from './useSettingsForm'

const templates = ['1', '2', '3']

/** Adds a choice and picks it. */
const withAdded = ({ saved }: SavedPick, added: string): SavedPick => ({
  saved: saved.includes(added) ? saved : [...saved, added],
  picked: added,
})
/** Removes a choice. If it was the one in use, the first takes its place. */
const withRemoved = ({ saved, picked }: SavedPick, removed: string): SavedPick => {
  const left = saved.filter((s) => s !== removed)
  return { saved: left, picked: picked === removed ? left[0] : picked }
}

export interface BrandingFormProps {
  branding: ProposalBranding
  standard: ProposalBranding
  onSave: (branding: ProposalBranding) => Promise<void>
}

/** Settings → Proposals: the logo, colors, template and pictures a proposal is made with. */
export function BrandingForm({ branding, standard, onSave }: BrandingFormProps) {
  const form = useSettingsForm({ saved: branding, onSave })
  const { values } = form
  const [kind, setKind] = useState<ProjectKind>('residential')
  const background = values.background[kind]
  const set = (update: Partial<ProposalBranding>) => form.change((v) => ({ ...v, ...update }))
  const setBackground = (type: 'solar' | 'addOn', pick: SavedPick) =>
    set({ background: { ...values.background, [kind]: { ...background, [type]: pick } } })

  return (
    <SettingsForm title="Proposals" form={form} standard={standard}>
      <FormSection title="Logo">
        <ImageField
          label="Proposal Logo"
          uploadLabel="Upload logo"
          shape="wide"
          value={values.logo}
          onChange={(logo) => set({ logo })}
          maxKb={500}
          helperText="JPG or PNG, up to 500 KB. Best at 696 × 111 pixels."
          empty="No logo yet"
        />
      </FormSection>

      <FormSection title="Brand Colors">
        <ColorPicker
          label="Primary"
          value={values.primaryColor}
          onChange={(primaryColor) => set({ primaryColor })}
        />
        <ColorPicker
          label="Secondary"
          value={values.secondaryColor}
          onChange={(secondaryColor) => set({ secondaryColor })}
        />
      </FormSection>

      <FormSection title="Cover" description="The previews use your logo, colors and Solar background.">
        <KindSwitch value={kind} onChange={setKind} />
        <TilePicker
          label="Template"
          tileWidth={size.coverTile}
          tiles={templates.map((template) => ({
            value: template,
            label: `Template ${template}`,
            picture: (
              <ProposalCover
                template={template}
                background={background.solar.picked}
                logo={values.logo}
                primaryColor={values.primaryColor.picked}
                secondaryColor={values.secondaryColor.picked}
              />
            ),
          }))}
          value={values.template[kind]}
          onChange={(template) => set({ template: { ...values.template, [kind]: template } })}
        />
        <BackgroundPicker
          key={`${kind}-solar`}
          label="Solar Background"
          value={background.solar}
          onChange={(pick) => setBackground('solar', pick)}
        />
        <BackgroundPicker
          key={`${kind}-addOn`}
          label="Add-On Background"
          value={background.addOn}
          onChange={(pick) => setBackground('addOn', pick)}
        />
      </FormSection>
    </SettingsForm>
  )
}

interface PickerProps {
  label: string
  value: SavedPick
  onChange: (value: SavedPick) => void
}

function ColorPicker({ label, value, onChange }: PickerProps) {
  const [typed, setTyped] = useState('')
  const [problem, setProblem] = useState<string>()
  const hex = /^#[0-9a-f]{6}$/i.test(typed.trim()) ? typed.trim().toLowerCase() : null

  function add() {
    if (!hex) return setProblem('Enter a color like #336699')
    onChange(withAdded(value, hex))
    setTyped('')
  }

  return (
    <TilePicker
      label={label}
      tileWidth={size.colorTile}
      tiles={value.saved.map((color, i) => ({
        value: color,
        label: color,
        picture: <Box sx={{ height: size.swatch }} style={{ backgroundColor: color }} />,
        // The first is the portal's own.
        onRemove: i === 0 ? undefined : () => onChange(withRemoved(value, color)),
      }))}
      value={value.picked}
      onChange={(picked) => onChange({ ...value, picked })}
    >
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 1.5, mt: 2 }}>
        <TextField
          label={`Add a ${label.toLowerCase()} color`}
          value={typed}
          onChange={(event) => {
            setTyped(event.target.value)
            setProblem(undefined)
          }}
          onKeyDown={(event) => {
            // Enter adds the color instead of saving the whole page.
            if (event.key !== 'Enter') return
            event.preventDefault()
            add()
          }}
          error={problem}
          helperText="Pick one, or type its code."
          slotProps={{
            htmlInput: { maxLength: 7 },
            input: {
              startAdornment: (
                <Box
                  component="input"
                  type="color"
                  aria-label={`Pick a ${label.toLowerCase()} color`}
                  value={hex ?? value.picked}
                  onChange={(event: { target: { value: string } }) => {
                    setTyped(event.target.value)
                    setProblem(undefined)
                  }}
                  sx={{
                    width: 32,
                    height: 32,
                    p: 0,
                    mr: 1,
                    border: 0,
                    bgcolor: 'transparent',
                    cursor: 'pointer',
                  }}
                />
              ),
            },
          }}
          sx={{ maxWidth: size.colorField }}
        />
        <Button variant="outlined" onClick={add} sx={{ mt: { xs: 0, sm: 3.5 } }}>
          Add color
        </Button>
      </Box>
    </TilePicker>
  )
}

function BackgroundPicker({ label, value, onChange }: PickerProps) {
  const hintId = useId()
  const [problem, setProblem] = useState<string>()
  return (
    <TilePicker
      label={label}
      tileWidth={size.coverTile}
      tiles={value.saved.map((image, i) => ({
        value: image,
        label: i === 0 ? 'Default picture' : `Your picture ${i}`,
        picture: <BackgroundPicture image={image} />,
        onRemove: i === 0 ? undefined : () => onChange(withRemoved(value, image)),
      }))}
      value={value.picked}
      onChange={(picked) => onChange({ ...value, picked })}
    >
      <Box sx={{ mt: 2 }}>
        <ImageButton
          label={`Upload ${label.toLowerCase()}`}
          maxKb={1024}
          onPick={(image) => onChange(withAdded(value, image))}
          onProblem={setProblem}
          describedBy={hintId}
        />
        <FormHelperText id={hintId} error={Boolean(problem)} sx={{ mx: 0, mt: 0.75, typography: 'body2' }}>
          {problem ? (
            <FieldError>{problem}</FieldError>
          ) : (
            'JPG or PNG, up to 1 MB. Best at 1728 × 997 pixels.'
          )}
        </FormHelperText>
      </Box>
    </TilePicker>
  )
}
