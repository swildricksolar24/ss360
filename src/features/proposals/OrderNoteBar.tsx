import { useRef } from 'react'
import { createPortal } from 'react-dom'
import { FormActions, useActionBarSlot, useFormSending, useUnsavedChanges } from '../../components/form'

export interface OrderNoteBarProps {
  /** The note on the order differs from what is in its box. */
  changed: boolean
  onSave: () => Promise<unknown>
  /** Puts back what was saved. */
  onCancel: () => void
}

/**
 * The page's Save bar for the order note, the same one a proposal has while it can still change. Asks
 * before leaving with a note that isn't saved.
 */
export function OrderNoteBar({ changed, onSave, onCancel }: OrderNoteBarProps) {
  const { state, send, reset } = useFormSending()
  const slot = useActionBarSlot()
  const form = useRef<HTMLElement>(null)
  const save = async () => {
    const saved = await send(async () => void (await onSave()))
    if (saved) reset()
    return saved
  }
  const unsaved = useUnsavedChanges({ dirty: changed, saving: state === 'sending', save, form })
  const failed = state === 'failed'
  const bar = changed && (
    <FormActions
      tone="changes"
      primaryLabel={failed ? 'Try Again' : 'Save Changes'}
      onPrimary={() => void save()}
      busy={state === 'sending'}
      error={failed ? "Couldn't save the note. Check your connection and try again." : undefined}
      cancelLabel="Cancel"
      onCancel={() => {
        reset()
        onCancel()
      }}
    />
  )
  return (
    <>
      {bar && slot ? createPortal(bar, slot) : bar}
      {unsaved.dialog}
    </>
  )
}
