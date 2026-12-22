import CloseIcon from '@mui/icons-material/Close'
import InsertDriveFileOutlined from '@mui/icons-material/InsertDriveFileOutlined'
import UploadFileOutlined from '@mui/icons-material/UploadFileOutlined'
import Box from '@mui/material/Box'
import FormControl from '@mui/material/FormControl'
import FormHelperText from '@mui/material/FormHelperText'
import FormLabel from '@mui/material/FormLabel'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import { useId, useState, type ChangeEvent, type DragEvent, type ReactNode } from 'react'
import { radius } from '../../theme'
import { FieldError } from './FieldError'
import { FieldLabel } from './FieldLabel'
import { focusRing, legendSx, requiredMarkSx, spanSx, visuallyHiddenSx, type FieldSpan } from './fieldLayout'

/** A file in the list. Prototype only: the file is never uploaded. */
export interface AttachedFile {
  name: string
  /** Size in bytes. */
  size: number
}

export interface AttachmentDropzoneProps {
  label: string
  files: readonly AttachedFile[]
  onChange: (files: AttachedFile[]) => void
  required?: boolean
  /** File types and limits, e.g. "JPG, PNG or PDF, up to 25 MB each." */
  helperText?: ReactNode
  error?: string
  /** Passed to the file input, e.g. ".jpg,.jpeg,.png,.pdf". */
  accept?: string
  maxFiles?: number
  maxSizeMb?: number
  span?: FieldSpan
}

function formatSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`
  return `${bytes} B`
}

/**
 * Drop files on the box or click it to browse; each file is listed under it with a remove button.
 * Files of another type, too-large files and files over the limit are left out, with a message saying why.
 */
export function AttachmentDropzone({
  label,
  files,
  onChange,
  required = false,
  helperText,
  error,
  accept,
  maxFiles,
  maxSizeMb,
  span = 'full',
}: AttachmentDropzoneProps) {
  const id = useId()
  const inputId = `${id}-input`
  const legendId = `${id}-legend`
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const [dragging, setDragging] = useState(false)
  const [rejected, setRejected] = useState<string>()
  const message = error ?? rejected

  // The browse window filters by type, but dropped files can be anything.
  const allowed = accept?.split(',').map((type) => type.trim().toLowerCase())
  const isAllowed = (name: string) =>
    !allowed || allowed.some((type) => !type.startsWith('.') || name.toLowerCase().endsWith(type))

  function addFiles(list: FileList | null) {
    if (!list?.length) return
    const incoming = Array.from(list)
    const limit = maxSizeMb ? maxSizeMb * 1024 * 1024 : Infinity
    const wrongType = incoming.filter((f) => !isAllowed(f.name))
    const usable = incoming.filter((f) => isAllowed(f.name))
    const tooBig = usable.filter((f) => f.size > limit)
    let next = [
      ...files,
      ...usable.filter((f) => f.size <= limit).map((f) => ({ name: f.name, size: f.size })),
    ]
    let problem: string | undefined
    if (wrongType.length)
      problem = `${wrongType.map((f) => f.name).join(', ')} ${wrongType.length === 1 ? "isn't a file type" : "aren't file types"} we can take.`
    if (tooBig.length) {
      problem = `${tooBig.map((f) => f.name).join(', ')} ${tooBig.length === 1 ? 'is' : 'are'} over ${maxSizeMb} MB.`
    }
    if (maxFiles && next.length > maxFiles) {
      next = next.slice(0, maxFiles)
      problem = `You can attach up to ${maxFiles} files.`
    }
    setRejected(problem)
    onChange(next)
  }

  function handleDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault()
    setDragging(false)
    addFiles(event.dataTransfer.files)
  }

  const describedBy = [helperText && hintId, message && errorId].filter(Boolean).join(' ') || undefined

  return (
    <FormControl
      component="fieldset"
      required={required}
      error={Boolean(message)}
      fullWidth
      sx={[spanSx(span), requiredMarkSx, { minWidth: 0 }]}
    >
      <FormLabel component="legend" id={legendId} sx={legendSx}>
        <FieldLabel label={label} required={required} />
      </FormLabel>
      <Box
        component="label"
        htmlFor={inputId}
        onDragOver={(event: DragEvent<HTMLElement>) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        sx={(theme) => ({
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 0.5,
          px: 2,
          py: 3,
          textAlign: 'center',
          border: '1px dashed',
          borderColor: dragging ? 'st.accentLine' : message ? 'error.main' : 'st.line',
          borderRadius: `${radius.card}px`,
          bgcolor: dragging ? 'st.selected' : message ? 'st.errorBg' : 'background.paper',
          cursor: 'pointer',
          '&:hover': { borderColor: 'st.accentLine', bgcolor: 'st.selected' },
          '&:has(input:focus-visible)': focusRing(theme),
        })}
      >
        <UploadFileOutlined sx={{ color: 'text.secondary' }} aria-hidden />
        <Typography variant="body1">
          <Box component="span" sx={{ color: 'secondary.main', fontWeight: 'fontWeightBold' }}>
            Browse files
          </Box>{' '}
          or drag and drop them here
        </Typography>
        {helperText && (
          <Typography id={hintId} variant="body2" color="textSecondary">
            {helperText}
          </Typography>
        )}
        <Box
          component="input"
          id={inputId}
          type="file"
          multiple
          accept={accept}
          aria-labelledby={legendId}
          aria-describedby={describedBy}
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            addFiles(event.target.files)
            event.target.value = ''
          }}
          sx={visuallyHiddenSx}
        />
      </Box>
      {message && (
        <FormHelperText id={errorId} sx={{ mx: 0 }}>
          <FieldError>{message}</FieldError>
        </FormHelperText>
      )}
      {files.length > 0 && (
        <Box
          component="ul"
          aria-label="Attached files"
          sx={{ listStyle: 'none', p: 0, m: 0, mt: 1, display: 'flex', flexDirection: 'column', gap: 1 }}
        >
          {files.map((file, index) => (
            <Box
              component="li"
              key={`${file.name}-${index}`}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                py: 0.5,
                pl: 1.5,
                pr: 0.5,
                border: 1,
                borderColor: 'st.line',
                borderRadius: `${radius.control}px`,
              }}
            >
              <InsertDriveFileOutlined sx={{ color: 'text.secondary' }} aria-hidden />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="subtitle1" noWrap>
                  {file.name}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  {formatSize(file.size)}
                </Typography>
              </Box>
              <IconButton
                aria-label={`Remove ${file.name}`}
                onClick={() => onChange(files.filter((_, i) => i !== index))}
              >
                <CloseIcon />
              </IconButton>
            </Box>
          ))}
        </Box>
      )}
    </FormControl>
  )
}
