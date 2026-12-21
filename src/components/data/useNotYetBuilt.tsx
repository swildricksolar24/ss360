import Snackbar from '@mui/material/Snackbar'
import { useState } from 'react'

/**
 * For buttons whose form hasn't been rebuilt on the standard form template yet. Clicking says
 * so instead of doing nothing. Remove each use as its form lands.
 */
export function useNotYetBuilt() {
  const [form, setForm] = useState<string | null>(null)
  const notice = (
    <Snackbar
      open={form !== null}
      autoHideDuration={4000}
      onClose={() => setForm(null)}
      message={form ? `"${form}" is being rebuilt on the new form template. Coming soon.` : ''}
    />
  )
  return { show: (name: string) => setForm(name), notice }
}
