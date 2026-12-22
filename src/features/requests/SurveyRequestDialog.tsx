import { useState } from 'react'
import type { NewSurveyRequest, Site } from '../../api/types'
import {
  AttachmentDropzone,
  FieldGrid,
  FormDialog,
  FormSection,
  TextField,
  useFormSending,
  type AttachedFile,
} from '../../components/form'
import { requestFiles, requestFilesHint } from './attachments'

/** The live portal's limit. */
const maxNote = 250

export interface SurveyRequestDialogProps {
  customer: string
  site: Site
  /** Sends the request. The window stays open with an error if this fails. */
  onSubmit: (request: NewSurveyRequest) => Promise<void>
  onClose: () => void
}

/**
 * Asks for a site survey. Same questions as the live portal's Site Survey Request window, on the
 * form standard. Nothing is required there, so nothing is here.
 */
export function SurveyRequestDialog({ customer, site, onSubmit, onClose }: SurveyRequestDialogProps) {
  const [note, setNote] = useState('')
  const [files, setFiles] = useState<AttachedFile[]>([])
  const { state, send } = useFormSending()

  return (
    <FormDialog
      title="Site Survey Request"
      description={`${customer} · ${site.type} · ${site.address}`}
      submitLabel="Submit Request"
      onSubmit={() =>
        void send(() =>
          onSubmit({
            siteNumber: site.siteNumber,
            note: note.trim(),
            attachments: files.map((f) => f.name),
          }),
        )
      }
      onClose={onClose}
      dirty={note.trim() !== '' || files.length > 0}
      state={state}
      size="sm"
      requiredNote={false}
    >
      <FormSection title="Note and attachments" headingLevel={3}>
        <FieldGrid columns={1}>
          <TextField
            label="Note"
            multiline
            minRows={4}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            helperText={`${note.length} of ${maxNote} characters`}
            slotProps={{ htmlInput: { maxLength: maxNote } }}
          />
          <AttachmentDropzone
            label="Attachments"
            files={files}
            onChange={setFiles}
            {...requestFiles}
            helperText={requestFilesHint}
          />
        </FieldGrid>
      </FormSection>
    </FormDialog>
  )
}
