import { useState } from 'react'
import type { MainService } from '../../api/types'
import { FieldGrid, FormDialog, FormSection, useFormSending } from '../../components/form'
import { MainServiceFields } from '../sites/MainServiceFields'
import { maxBackfeed } from './backfeed'
import { PowerOutputRows } from './PowerOutput'

export interface BackfeedDialogProps {
  panel: MainService
  /** The main service work on the proposal. */
  work: { maxBackfeed?: number }[]
  powerOutput: number | null
  /** For this proposal only. The window stays open with an error if this fails. */
  onSave: (panel: MainService) => unknown
  onClose: () => void
}

/** Power Output: whether the main panel can take the inverter's breaker, for the ratings picked here. */
export function BackfeedDialog({ panel, work, powerOutput, onSave, onClose }: BackfeedDialogProps) {
  const [value, setValue] = useState(panel)
  const max = maxBackfeed(value, work)
  const { state, send } = useFormSending()
  return (
    <FormDialog
      title="Power Output"
      description="Starts from the site's main service. A change here is for this proposal only."
      size="sm"
      submitLabel="Save"
      dirty={JSON.stringify(value) !== JSON.stringify(panel)}
      state={state}
      failedMessage="Couldn't save the ratings. Check your connection and try again."
      onClose={onClose}
      onSubmit={() =>
        void send(async () => {
          await onSave(value)
        })
      }
    >
      <FormSection title="Main Panel" headingLevel={3}>
        <FieldGrid columns={1}>
          <MainServiceFields value={value} onChange={setValue} allRequired />
        </FieldGrid>
        <PowerOutputRows output={powerOutput} max={max} />
      </FormSection>
    </FormDialog>
  )
}
