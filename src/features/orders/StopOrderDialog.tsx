import Typography from '@mui/material/Typography'
import { useState } from 'react'
import type { NewOrderStop, Order, StopNotify } from '../../api/types'
import { CheckboxGroup, FormDialog, FormSection, TextField, useFormSending } from '../../components/form'

/** Live's wording and order for each. */
const kinds = {
  cancel: {
    title: 'Cancel Order',
    heading: 'Attention: This action cannot be undone.',
    text: 'Once canceled, no changes or modifications can take place on the order. You may provide a reason for the cancellation and who you would like to notify. Please confirm how you would like to proceed.',
    notify: ['Dealer', 'DRM', 'Account Rep'],
    failed: "Couldn't cancel the order. Check your connection and try again.",
  },
  hold: {
    title: 'Place Order on Hold',
    heading: 'What a hold does',
    text: 'By placing an order on hold, no modifications can be made. Once the hold is removed, you can modify accordingly. You may provide a reason for the hold and who you would like to notify. Please confirm how you would like to proceed.',
    notify: ['DRM', 'Dealer', 'Account Rep'],
    failed: "Couldn't place the order on hold. Check your connection and try again.",
  },
} satisfies Record<'cancel' | 'hold', { notify: StopNotify[]; [text: string]: unknown }>

/** The live portal's limit. */
const maxNote = 100

export interface StopOrderDialogProps {
  kind: keyof typeof kinds
  order: Order
  /** The window stays open with an error if this fails. */
  onConfirm: (stop: NewOrderStop) => Promise<unknown>
  onClose: () => void
}

/** Cancel Order and Place on Hold: why, and who should hear about it. */
export function StopOrderDialog({ kind, order, onConfirm, onClose }: StopOrderDialogProps) {
  const { title, heading, text, notify: people, failed } = kinds[kind]
  const [reason, setReason] = useState('')
  const [notify, setNotify] = useState<string[]>([])
  const { state, send } = useFormSending()

  async function confirm() {
    const done = await send(async () => {
      await onConfirm({ reason, notify: notify as StopNotify[] })
    })
    if (done) onClose()
  }

  return (
    <FormDialog
      title={title}
      description={`Order ${order.proposalNumber}, ${order.name}`}
      size="sm"
      requiredNote={false}
      submitLabel="Confirm"
      onSubmit={() => void confirm()}
      onClose={onClose}
      dirty={reason !== '' || notify.length > 0}
      state={state}
      failedMessage={failed}
    >
      <FormSection title={heading} headingLevel={3}>
        <Typography>{text}</Typography>
        <TextField
          label="Note"
          multiline
          minRows={2}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          helperText={`${reason.length} of ${maxNote} characters`}
          slotProps={{ htmlInput: { maxLength: maxNote } }}
        />
        <CheckboxGroup
          label="Notify"
          options={people.map((p) => ({ value: p, label: p }))}
          value={notify}
          onChange={setNotify}
        />
      </FormSection>
    </FormDialog>
  )
}
