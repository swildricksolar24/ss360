import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import { useState } from 'react'
import type { NewFiles } from '../../api/types'
import {
  AttachmentDropzone,
  fileNameErrors,
  FormDialog,
  FormSection,
  useFormSending,
  type AttachedFile,
} from '../../components/form'
import { requestFiles, requestFilesHint } from '../requests/attachments'

export interface AddFileDialogProps {
  customer: string
  /** Adds the files to the account. The window stays open with an error if this fails. */
  onSubmit: (files: NewFiles) => Promise<void>
  onClose: () => void
}

/**
 * Files to keep with an account. Same as the live portal's "Upload File(s)" window: each file can be
 * renamed first, and all of them can be filed under Utility.
 */
export function AddFileDialog({ customer, onSubmit, onClose }: AddFileDialogProps) {
  const [files, setFiles] = useState<AttachedFile[]>([])
  const [utility, setUtility] = useState(false)
  const [tried, setTried] = useState(false)
  const { state, send } = useFormSending()
  const nameErrors = fileNameErrors(files)

  function submit() {
    setTried(true)
    if (!files.length || Object.keys(nameErrors).length) return
    void send(() => onSubmit({ names: files.map((f) => f.name.trim()), utility }))
  }

  return (
    <FormDialog
      title="Add Files"
      description={customer}
      size="sm"
      submitLabel={files.length > 1 ? `Add ${files.length} Files` : 'Add File'}
      onSubmit={submit}
      onClose={onClose}
      dirty={files.length > 0}
      state={state}
      failedMessage="Couldn't add the files. Check your connection and try again."
    >
      <FormSection title="Account files" headingLevel={3}>
        <AttachmentDropzone
          label="Files"
          required
          files={files}
          onChange={setFiles}
          {...requestFiles}
          helperText={requestFilesHint}
          error={tried && !files.length ? 'Choose at least one file' : undefined}
          renamable
          nameErrors={tried ? nameErrors : undefined}
        />
        {files.length > 0 && (
          <FormControlLabel
            label={files.length > 1 ? 'Add all to Utility' : 'Add to Utility'}
            control={<Checkbox checked={utility} onChange={(event) => setUtility(event.target.checked)} />}
            sx={{ alignSelf: 'flex-start' }}
          />
        )}
      </FormSection>
    </FormDialog>
  )
}
