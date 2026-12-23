import { useState } from 'react'
import type { Site, SiteStatus } from '../../api/types'
import { FormDialog, FormSection, SelectField, useFormSending } from '../../components/form'

const statuses: SiteStatus[] = ['New Lead', 'Contacted', 'Proposal Sent', 'Sold', 'Lost']

export interface SiteStatusDialogProps {
  site: Site
  onSave: (status: SiteStatus) => Promise<void>
  onClose: () => void
}

/** Changes where a site is in its sale. */
export function SiteStatusDialog({ site, onSave, onClose }: SiteStatusDialogProps) {
  const [status, setStatus] = useState(site.siteStatus)
  const { state, send } = useFormSending()
  return (
    <FormDialog
      title="Update Site Status"
      description={`${site.siteNumber} · ${site.name}`}
      size="sm"
      submitLabel="Update"
      dirty={status !== site.siteStatus}
      state={state}
      failedMessage="Couldn't update the site. Check your connection and try again."
      onSubmit={() => (status === site.siteStatus ? onClose() : void send(() => onSave(status)))}
      onClose={onClose}
    >
      <FormSection title="Site status" headingLevel={3}>
        <SelectField
          label="Site Status"
          required
          options={statuses.map((s) => ({ value: s, label: s }))}
          value={status}
          onChange={(value) => setStatus(value as SiteStatus)}
        />
      </FormSection>
    </FormDialog>
  )
}
