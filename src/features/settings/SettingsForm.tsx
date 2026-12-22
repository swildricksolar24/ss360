import Box from '@mui/material/Box'
import Snackbar from '@mui/material/Snackbar'
import type { ReactNode } from 'react'
import { FormActions, FormPage } from '../../components/form'
import type { SettingsFormState } from './useSettingsForm'

export interface SettingsFormProps<T> {
  /** The tab's name. The page around it shows the h1. */
  title: string
  form: SettingsFormState<T>
  /** The portal's own values, for tabs with "Reset to default". */
  standard?: T
  children: ReactNode
}

/** One Settings tab on the form standard: its sections, and a bar to save or undo. */
export function SettingsForm<T>({ title, form, standard, children }: SettingsFormProps<T>) {
  const failed = form.state === 'failed'
  return (
    <Box ref={form.root}>
      <FormPage
        title={title}
        showTitle={false}
        onSubmit={() => void form.save()}
        actions={
          <FormActions
            primaryLabel={failed ? 'Try again' : 'Save changes'}
            primaryDisabled={!form.dirty}
            busy={form.state === 'sending'}
            secondaryLabel={standard && 'Reset to default'}
            onSecondary={() => standard && form.fill(standard)}
            cancelLabel={form.dirty ? 'Undo changes' : undefined}
            onCancel={form.undo}
            error={failed ? "Couldn't save the settings. Check your connection and try again." : undefined}
          />
        }
      >
        {children}
      </FormPage>
      {form.leaveDialog}
      <Snackbar
        open={form.justSaved}
        autoHideDuration={4000}
        onClose={form.closeNotice}
        message="Settings saved."
      />
    </Box>
  )
}
