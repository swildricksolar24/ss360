import { useState } from 'react'
import type { Site, SiteStatus } from '../../api/types'
import { HistoryTable, type HistoryEvent } from '../../components/data/HistoryDialog'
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
  /** What it is called: "Site Status" on the list of sites, "Lead Status" on the account page. */
  noun?: string
  /** One site's past changes, shown under the fields. */
  history?: HistoryEvent[]
}

/** Changes where one or several sites are in their sale. With one site, it can show the history too. */
export function SiteStatusDialog({
  sites,
  onSave,
  onClose,
  noun = 'Site Status',
  history,
}: SiteStatusDialogProps) {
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
      title={`Update ${noun}`}
      description={several ? `${countSites(sites.length)} checked` : `${first.siteNumber} · ${first.name}`}
      size={history ? 'md' : 'sm'}
      submitLabel="Update"
      dirty={dirty}
      state={state}
      failedMessage={`Couldn't update the ${several ? 'sites' : 'site'}. Check your connection and try again.`}
      onSubmit={save}
      onClose={onClose}
    >
      <FormSection title={noun} headingLevel={3}>
        {several && <SiteNames sites={sites} />}
        <SelectField
          label={noun}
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
      {history && (
        <FormSection title="History" headingLevel={3}>
          <HistoryTable label={`${noun} History`} events={history} />
        </FormSection>
      )}
    </FormDialog>
  )
}
