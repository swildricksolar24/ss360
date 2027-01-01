import Box from '@mui/material/Box'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import { useState } from 'react'
import type { AccountFile } from '../../api/types'
import { FormDialog, useFormSending } from '../../components/form'
import { formatDate } from '../../lib/format'

export interface LinkFilesDialogProps {
  /** Everything on file for the site. */
  siteFiles: readonly AccountFile[]
  /** The ones already on the proposal. */
  linked: readonly AccountFile[]
  /** The office has the order: files can be added to it, but not taken off. */
  addOnly?: boolean
  /** Makes exactly these part of the proposal. The window stays open with an error if this fails. */
  onSave: (ids: string[]) => Promise<unknown>
  onClose: () => void
}

/** Picks which of the site's files are part of the proposal, without uploading them again. */
export function LinkFilesDialog({
  siteFiles,
  linked,
  addOnly = false,
  onSave,
  onClose,
}: LinkFilesDialogProps) {
  const isLinked = (id: string) => linked.some((f) => f.id === id)
  const [picked, setPicked] = useState(() => linked.map((f) => f.id))
  const { state, send } = useFormSending()
  return (
    <FormDialog
      title="Link Site Files"
      description="Checked files are part of the proposal and its order."
      size="sm"
      submitLabel="Save"
      dirty={siteFiles.some(({ id }) => isLinked(id) !== picked.includes(id))}
      state={state}
      failedMessage="Couldn't change the files. Check your connection and try again."
      onSubmit={() =>
        void send(async () => {
          await onSave(picked)
        })
      }
      onClose={onClose}
    >
      <Box component="ul" aria-label="Site files" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {siteFiles.map(({ id, name, type, date }) => (
          <li key={id}>
            <FormControlLabel
              disabled={addOnly && isLinked(id)}
              control={
                <Checkbox
                  color="secondary"
                  checked={picked.includes(id)}
                  onChange={(event) =>
                    setPicked(event.target.checked ? [...picked, id] : picked.filter((p) => p !== id))
                  }
                />
              }
              label={
                <>
                  <Box component="span" sx={{ overflowWrap: 'anywhere' }}>
                    {name}
                  </Box>
                  <Box
                    component="span"
                    sx={{ display: 'block', typography: 'body2', color: 'text.secondary' }}
                  >
                    {type}, added {formatDate(date)}
                  </Box>
                </>
              }
            />
          </li>
        ))}
      </Box>
    </FormDialog>
  )
}
