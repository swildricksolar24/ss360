import { useState } from 'react'

export type SendingState = 'ready' | 'sending' | 'failed'

/**
 * Keeps track of sending a form: hand `state` to <FormDialog> (or <FormActions>), and call `send` once
 * the fields check out. `send` answers whether it worked.
 */
export function useFormSending() {
  const [state, setState] = useState<SendingState>('ready')
  async function send(action: () => Promise<void>): Promise<boolean> {
    setState('sending')
    try {
      await action()
      return true
    } catch {
      setState('failed')
      return false
    }
  }
  /** For a form that stays on screen after it is sent. */
  const reset = () => setState('ready')
  return { state, send, reset }
}
