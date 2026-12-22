import { useRef, type RefObject } from 'react'
import { useBeforeUnload, useBlocker } from 'react-router'
import { goToFirstError } from './firstError'
import { UnsavedChangesDialog } from './UnsavedChangesDialog'

export interface UnsavedChangesOptions {
  dirty: boolean
  saving: boolean
  /** Checks and saves. Answers whether it was saved. */
  save: () => Promise<boolean>
  /** Around the form: if saving on the way out finds a problem, its first error gets focus. */
  form: RefObject<HTMLElement | null>
}

/**
 * Asks before leaving a form with edits, inside the app or by closing the tab. Render `dialog` on the
 * page. Call `allowLeaving` when a save is about to move on by itself.
 */
export function useUnsavedChanges({ dirty, saving, save, form }: UnsavedChangesOptions) {
  const free = useRef(false)
  const blocker = useBlocker(() => dirty && !free.current)
  useBeforeUnload((event) => {
    if (dirty && !free.current) event.preventDefault()
  })

  async function saveAndLeave() {
    if (await save()) return blocker.proceed?.()
    blocker.reset?.()
    goToFirstError(form.current)
  }

  return {
    allowLeaving: () => {
      free.current = true
    },
    dialog: (
      <UnsavedChangesDialog
        open={blocker.state === 'blocked'}
        saving={saving}
        onKeepEditing={() => blocker.reset?.()}
        onDiscard={() => blocker.proceed?.()}
        onSave={() => void saveAndLeave()}
      />
    ),
  }
}
