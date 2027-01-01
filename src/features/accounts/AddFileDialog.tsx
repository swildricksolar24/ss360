import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Chip from '@mui/material/Chip'
import FormControlLabel from '@mui/material/FormControlLabel'
import { useState } from 'react'
import type { NewFiles } from '../../api/types'
import {
  AttachmentDropzone,
  fileNameErrors,
  FormDialog,
  useFormSending,
  type AttachedFile,
} from '../../components/form'
import { requestFiles, requestFilesHint } from '../requests/attachments'

export interface AddFileDialogProps {
  customer: string
  /** For the utility bill: what is picked starts under Utility. */
  utilityBill?: boolean
  /** Adds the files to the account. The window stays open with an error if this fails. */
  onSubmit: (files: NewFiles) => Promise<unknown>
  onClose: () => void
}

/** A file in the window: whether it's ticked, and whether it goes under Utility. */
type PickedFile = AttachedFile & { picked?: boolean; utility?: boolean }

/**
 * Files to keep with an account: drop or browse for them, rename or remove any, then tick some or
 * all and file them under Utility.
 */
export function AddFileDialog({ customer, utilityBill = false, onSubmit, onClose }: AddFileDialogProps) {
  const [files, setFiles] = useState<PickedFile[]>([])
  const [tried, setTried] = useState(false)
  const { state, send } = useFormSending()
  const nameErrors = fileNameErrors(files)
  const picked = files.filter((f) => f.picked).length
  const update = (index: number, change: Partial<PickedFile>) =>
    setFiles(files.map((f, i) => (i === index ? { ...f, ...change } : f)))

  /** Files the ticked files under Utility, or takes them out, and unticks them. */
  const fileUnder = (utility: boolean) =>
    setFiles(files.map((f) => (f.picked ? { ...f, utility, picked: false } : f)))

  function submit() {
    setTried(true)
    if (!files.length || Object.keys(nameErrors).length) return
    void send(async () => {
      await onSubmit({ files: files.map((f) => ({ name: f.name.trim(), utility: f.utility === true })) })
    })
  }

  return (
    <FormDialog
      title={utilityBill ? 'Add Utility Bill' : 'Add Files'}
      description={customer}
      size="md"
      submitLabel={files.length > 1 ? `Add ${files.length} Files` : 'Add File'}
      onSubmit={submit}
      onClose={onClose}
      dirty={files.length > 0}
      state={state}
      failedMessage="Couldn't add the files. Check your connection and try again."
    >
      <AttachmentDropzone
        label="Files"
        required
        files={files}
        onChange={(next: PickedFile[]) =>
          setFiles(next.map((f) => ({ ...f, utility: f.utility ?? utilityBill })))
        }
        {...requestFiles}
        helperText={requestFilesHint}
        error={tried && !files.length ? 'Choose at least one file' : undefined}
        renamable
        nameErrors={tried ? nameErrors : undefined}
        listTools={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mt: 1.5, pl: 0.5 }}>
            <FormControlLabel
              label={picked ? `${picked} of ${files.length} selected` : 'Select all'}
              control={
                <Checkbox
                  checked={picked === files.length}
                  indeterminate={picked > 0 && picked < files.length}
                  onChange={(event) => setFiles(files.map((f) => ({ ...f, picked: event.target.checked })))}
                />
              }
            />
            <Box sx={{ display: 'flex', gap: 1, ml: 'auto' }}>
              {files.some((f) => f.picked && f.utility) && (
                <Button variant="text" onClick={() => fileUnder(false)}>
                  Remove from Utility
                </Button>
              )}
              <Button variant="outlined" disabled={!picked} onClick={() => fileUnder(true)}>
                Apply to Utility
              </Button>
            </Box>
          </Box>
        }
        rowStart={(index) => (
          <Checkbox
            checked={files[index].picked === true}
            onChange={(event) => update(index, { picked: event.target.checked })}
            slotProps={{ input: { 'aria-label': `Select ${files[index].name}` } }}
            sx={{ ml: -1, mr: -1 }}
          />
        )}
        rowTag={(index) =>
          files[index].utility && <Chip label="Utility" size="small" color="secondary" variant="outlined" />
        }
      />
    </FormDialog>
  )
}
