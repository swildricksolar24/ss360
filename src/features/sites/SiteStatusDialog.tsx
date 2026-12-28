import { useState } from 'react'
import type { Site, SiteStatus } from '../../api/types'
import { FormDialog, FormSection, SelectField, TextField, useFormSending } from '../../components/form'
import { countSites } from './countSites'
import { SiteNames } from './SiteNames'

const statuses: SiteStatus[] = ['New Lead', 'Contacted', 'Proposal Sent', 'Sold', 'Lost']

/** The live portal's limit. */
const maxNotes = 500

export interface SiteStatusDialogProps {
  sites: Site[]
  /** The window stays open with an error if this fails. */
  onSave: (status: SiteStatus, notes: string) => Promise<void>
  onClose: () => void
}

/** Changes where one or several sites are in their sale. */
export function SiteStatusDialog({ sites, onSave, onClose }: SiteStatusDialogProps) {
  const [first] = sites
  const several = sites.length > 1
  /** Empty when they differ, so nobody changes them all to the first one's by accident. */
  const now = sites.every((s) => s.siteStatus === first.siteStatus) ? first.siteStatus : ''
  const [status, setStatus] = useState<SiteStatus | ''>(now)
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string>()
  const { state, send } = useFormSending()
  const dirty = status !== now || notes.trim() !== ''

  function save() {
    if (status === '') setError('Pick a status')
    else if (dirty) void send(() => onSave(status, notes.trim()))
    else onClose()
  }

  return (
    <FormDialog
      title="Update Site Status"
      description={several ? `${countSites(sites.length)} checked` : `${first.siteNumber} · ${first.name}`}
      size="sm"
      submitLabel="Update"
      dirty={dirty}
      state={state}
      failedMessage={`Couldn't update the ${several ? 'sites' : 'site'}. Check your connection and try again.`}
      onSubmit={save}
      onClose={onClose}
    >
      <FormSection title="Site status" headingLevel={3}>
        {several && <SiteNames sites={sites} />}
        <SelectField
          label="Site Status"
          required
          options={statuses.map((s) => ({ value: s, label: s }))}
          value={status}
          error={error}
          onChange={(value) => {
            setStatus(value as SiteStatus)
            setError(undefined)
          }}
        />
        <TextField
          label="Notes"
          multiline
          minRows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          helperText={`${notes.length} of ${maxNotes} characters`}
          slotProps={{ htmlInput: { maxLength: maxNotes } }}
        />
      </FormSection>
    </FormDialog>
  )
}
