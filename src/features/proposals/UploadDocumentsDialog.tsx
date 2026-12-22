import { useState } from 'react'
import {
  AttachmentDropzone,
  FormDialog,
  FormSection,
  useFormSending,
  type AttachedFile,
} from '../../components/form'
import { requestFiles, requestFilesHint } from '../requests/attachments'

export interface UploadDocumentsDialogProps {
  /** Adds the files to the order. The window stays open with an error if this fails. */
  onUpload: (names: string[]) => Promise<void>
  onClose: () => void
}

/** The live portal's "Upload File(s)" window for an order's documents. */
export function UploadDocumentsDialog({ onUpload, onClose }: UploadDocumentsDialogProps) {
  const [files, setFiles] = useState<AttachedFile[]>([])
  const [tried, setTried] = useState(false)
  const { state, send } = useFormSending()
  return (
    <FormDialog
      title="Upload Documents"
      size="sm"
      submitLabel="Upload"
      dirty={files.length > 0}
      state={state}
      failedMessage="Couldn't upload the files. Check your connection and try again."
      onSubmit={() => {
        setTried(true)
        if (files.length) void send(() => onUpload(files.map((f) => f.name)))
      }}
      onClose={onClose}
    >
      <FormSection title="Order documents" headingLevel={3}>
        <AttachmentDropzone
          label="Files"
          required
          files={files}
          onChange={setFiles}
          {...requestFiles}
          helperText={requestFilesHint}
          error={tried && !files.length ? 'Choose at least one file' : undefined}
        />
      </FormSection>
    </FormDialog>
  )
}
