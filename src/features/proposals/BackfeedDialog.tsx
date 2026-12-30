import { useState } from 'react'
import type { MainService } from '../../api/types'
import { ListRow, RowList } from '../../components/data'
import { FieldGrid, FormDialog, FormSection, useFormSending } from '../../components/form'
import { MainServiceFields } from '../sites/MainServiceFields'
import { maxBackfeed } from './backfeed'

export interface BackfeedDialogProps {
  panel: MainService
  /** The main service work on the proposal. */
  work: { maxBackfeed?: number }[]
  powerOutput: number | null
  /** For this proposal only. The window stays open with an error if this fails. */
  onSave: (panel: MainService) => unknown
  onClose: () => void
}

/** Whether the main panel can take the inverter's breaker, for the ratings picked here. */
export function BackfeedDialog({ panel, work, powerOutput, onSave, onClose }: BackfeedDialogProps) {
  const [value, setValue] = useState(panel)
  const { state, send } = useFormSending()
  return (
    <FormDialog
      title="Backfeed Breaker (AMP)"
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
        <RowList label="Backfeed">
          <ListRow compact detail="Max Backfeed" end={<b>{maxBackfeed(value, work)} AMP</b>} />
          <ListRow
            compact
            detail="Power Output (Nearest Backfeed Breaker)"
            end={<b>{powerOutput === null ? '--' : `${powerOutput} AMP`}</b>}
          />
        </RowList>
      </FormSection>
    </FormDialog>
  )
}
