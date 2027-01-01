import ChevronLeft from '@mui/icons-material/ChevronLeft'
import ChevronRight from '@mui/icons-material/ChevronRight'
import CloseIcon from '@mui/icons-material/Close'
import CloseFullscreen from '@mui/icons-material/CloseFullscreen'
import DriveFileRenameOutline from '@mui/icons-material/DriveFileRenameOutline'
import FileDownloadOutlined from '@mui/icons-material/FileDownloadOutlined'
import ImageOutlined from '@mui/icons-material/ImageOutlined'
import InfoOutlined from '@mui/icons-material/InfoOutlined'
import OpenInFull from '@mui/icons-material/OpenInFull'
import PrintOutlined from '@mui/icons-material/PrintOutlined'
import ShareOutlined from '@mui/icons-material/ShareOutlined'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { useEffect, useId, useState, type ReactNode } from 'react'
import type { AccountFile, Site } from '../../api/types'
import { ConfirmDialog, StatusChip, useNotYetBuilt } from '../../components/data'
import { splitFileName, TextField, useFormSending } from '../../components/form'
import { formatDateTime } from '../../lib/format'
import { layout, shadow } from '../../theme'
import { fileFor, fileKind, isPicture } from './accountFiles'
import { Facts } from './AccountRecordPanel'

export interface FileViewerProps {
  /** The files, in the order the arrows step through them. */
  files: readonly AccountFile[]
  /** The file showing, or null when the window is closed. */
  openId: string | null
  onOpen: (id: string | null) => void
  /** The account's sites, for the file's details. */
  sites: readonly Site[]
  /** Left out, the file can't be renamed here. */
  onRename?: (id: string, name: string) => Promise<unknown>
  /** Deletes the file for good. */
  onDelete?: (id: string) => Promise<unknown>
  /** On a proposal, in place of deleting: takes the file off it. */
  onUnlink?: (id: string) => Promise<unknown>
}

/**
 * One of an account's files, shown large: Rename, Share, Print and Download over it, Details when
 * asked for, Expand to fill the screen, arrows to the files before and after it, then Delete and Done.
 */
export function FileViewer({ files, openId, onOpen, sites, onRename, onDelete, onUnlink }: FileViewerProps) {
  const index = files.findIndex((f) => f.id === openId)
  const file = files[index] as AccountFile | undefined
  const [renaming, setRenaming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [details, setDetails] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const titleId = useId()
  const { show, notice } = useNotYetBuilt()
  const go = (step: number) => {
    const next = files[index + step]
    if (!next) return
    setRenaming(false)
    onOpen(next.id)
  }
  const close = () => {
    setRenaming(false)
    setExpanded(false)
    onOpen(null)
  }

  // The arrow keys step through the files too, unless a field is in use.
  useEffect(() => {
    if (!file || renaming || deleting) return
    const step = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement).closest('input, textarea')) return
      if (event.key === 'ArrowLeft') go(-1)
      if (event.key === 'ArrowRight') go(1)
    }
    document.addEventListener('keydown', step)
    return () => document.removeEventListener('keydown', step)
  })

  if (!file) return notice
  const tool = (label: string, icon: ReactNode, onClick: () => void, pressed?: boolean) => (
    <Tooltip title={label}>
      <IconButton
        aria-label={label}
        aria-pressed={pressed}
        onClick={onClick}
        sx={{
          border: 1,
          borderColor: pressed ? 'secondary.main' : 'divider',
          color: pressed ? 'secondary.main' : undefined,
        }}
      >
        {icon}
      </IconButton>
    </Tooltip>
  )
  const arrow = (side: 'left' | 'right', label: string, step: number, icon: ReactNode) => (
    <IconButton
      aria-label={label}
      disabled={!files[index + step]}
      onClick={() => go(step)}
      sx={{
        position: 'absolute',
        top: '50%',
        [side]: 12,
        transform: 'translateY(-50%)',
        bgcolor: 'background.paper',
        border: 1,
        borderColor: 'divider',
        boxShadow: shadow.panel,
        '&:hover': { bgcolor: 'background.paper' },
        '&.Mui-disabled': { bgcolor: 'background.paper', opacity: 0.5 },
      }}
    >
      {icon}
    </IconButton>
  )

  return (
    <>
      <Dialog open onClose={close} aria-labelledby={titleId} fullWidth maxWidth="lg" fullScreen={expanded}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', px: 2, pt: 2, pb: 1.5 }}>
          <Box sx={{ flex: '1 1 240px', minWidth: 0, display: 'flex', alignItems: 'center', gap: 1 }}>
            {renaming && onRename ? (
              <RenameFile
                key={file.id}
                file={file}
                taken={files.filter((f) => f.id !== file.id).map((f) => f.name.toLowerCase())}
                onSave={async (name) => {
                  await onRename(file.id, name)
                }}
                onDone={() => setRenaming(false)}
              />
            ) : (
              <>
                <Typography id={titleId} variant="h2" sx={{ overflowWrap: 'anywhere' }}>
                  {file.name}
                </Typography>
                <StatusChip label={file.type} />
              </>
            )}
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            {onRename && !renaming && tool('Rename', <DriveFileRenameOutline />, () => setRenaming(true))}
            {tool('Share', <ShareOutlined />, () => show('Share'))}
            {tool('Print', <PrintOutlined />, () => show('Print'))}
            {tool('Download', <FileDownloadOutlined />, () => show('Download'))}
            {tool('Details', <InfoOutlined />, () => setDetails(!details), details)}
            {tool(
              expanded ? 'Exit full screen' : 'Expand',
              expanded ? <CloseFullscreen /> : <OpenInFull />,
              () => setExpanded(!expanded),
            )}
            <IconButton aria-label="Close" onClick={close}>
              <CloseIcon />
            </IconButton>
          </Box>
        </Box>
        <Box
          sx={{
            flex: expanded ? 1 : undefined,
            minHeight: 0,
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            gap: 1.5,
            px: 2,
          }}
        >
          <Box
            sx={{
              position: 'relative',
              flex: 1,
              minWidth: 0,
              height: expanded ? { xs: layout.filePreviewHeight, md: 'auto' } : layout.filePreviewHeight,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              p: 1.5,
              borderRadius: 1,
              bgcolor: 'background.default',
              overflow: 'hidden',
            }}
          >
            <Preview file={file} />
            {arrow('left', 'Previous file', -1, <ChevronLeft />)}
            {arrow('right', 'Next file', 1, <ChevronRight />)}
          </Box>
          {details && (
            <Box
              component="section"
              aria-label="Details"
              sx={{ width: { xs: 'auto', md: layout.fileDetailsWidth }, flexShrink: 0, overflowY: 'auto' }}
            >
              <Typography
                variant="overline"
                component="h3"
                sx={{ color: 'text.secondary', display: 'block', mb: 1 }}
              >
                Details
              </Typography>
              <Facts
                items={[
                  ['Site', fileFor(file, sites)],
                  ['Type', file.type],
                  ['File Type', fileKind(file)],
                  ['Added On', formatDateTime(file.date)],
                  ['Added By', file.addedBy ?? ''],
                ]}
              />
            </Box>
          )}
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2, pt: 2, pb: 2 }}>
          {onDelete && (
            <Button variant="contained" color="error" onClick={() => setDeleting(true)}>
              Delete
            </Button>
          )}
          {onUnlink && (
            <Button variant="outlined" onClick={() => setDeleting(true)}>
              Remove from Proposal
            </Button>
          )}
          <Typography variant="body2" color="textSecondary" sx={{ mx: 'auto', px: 1 }}>
            {index + 1} of {files.length}
          </Typography>
          <Button variant="contained" onClick={close}>
            Done
          </Button>
        </Box>
      </Dialog>
      {deleting && onUnlink && (
        <ConfirmDialog
          title="Remove this file from the proposal?"
          confirmLabel="Remove"
          failedMessage="Couldn't remove the file. Check your connection and try again."
          onConfirm={async () => {
            await onUnlink(file.id)
            setDeleting(false)
            close()
          }}
          onClose={() => setDeleting(false)}
        >
          It stays with the site's files, so you can link it again.
        </ConfirmDialog>
      )}
      {deleting && onDelete && (
        <ConfirmDialog
          title="Delete this file?"
          confirmLabel="Delete File"
          failedMessage="Couldn't delete the file. Check your connection and try again."
          onConfirm={async () => {
            await onDelete(file.id)
            setDeleting(false)
            close()
          }}
          onClose={() => setDeleting(false)}
        >
          It comes off the account for everyone. This can't be undone.
        </ConfirmDialog>
      )}
      {notice}
    </>
  )
}

/** A stand-in for the file itself: the prototype doesn't keep files, so it draws a page or a photo. */
function Preview({ file }: { file: AccountFile }) {
  const picture = isPicture(file)
  return (
    <Box
      role="img"
      aria-label={`Preview of ${file.name}`}
      sx={{
        height: '100%',
        maxWidth: '100%',
        aspectRatio: picture ? '4 / 3' : '8.5 / 11',
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
        p: picture ? 0 : 4,
        alignItems: picture ? 'center' : 'stretch',
        justifyContent: picture ? 'center' : 'flex-start',
        bgcolor: picture ? 'action.hover' : 'background.paper',
        boxShadow: shadow.panel,
        borderRadius: 0.5,
        overflow: 'hidden',
      }}
    >
      {picture ? (
        <ImageOutlined sx={{ fontSize: 64, color: 'text.secondary' }} />
      ) : (
        <>
          <Typography variant="subtitle2" noWrap>
            {file.name}
          </Typography>
          {[90, 100, 95, 70, 0, 100, 85, 92, 60, 0, 100, 96, 80].map((width, i) => (
            <Box
              key={i}
              sx={{ height: 8, width: `${width}%`, flexShrink: 0, borderRadius: 1, bgcolor: 'action.hover' }}
            />
          ))}
        </>
      )}
    </Box>
  )
}

function RenameFile({
  file,
  taken,
  onSave,
  onDone,
}: {
  file: AccountFile
  /** Other files' names, in lower case. */
  taken: readonly string[]
  onSave: (name: string) => Promise<void>
  onDone: () => void
}) {
  const [base, extension] = splitFileName(file.name)
  const [name, setName] = useState(base)
  const [error, setError] = useState<string>()
  const { state, send } = useFormSending()
  async function save() {
    const next = name.trim() + extension
    if (!name.trim()) return setError('Enter a file name')
    if (taken.includes(next.toLowerCase()))
      return setError('Another file has this name. Use a different one.')
    if (await send(() => onSave(next))) onDone()
  }
  return (
    <Box
      component="form"
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        void save()
      }}
      sx={{ flex: 1, display: 'flex', alignItems: 'flex-start', gap: 1, flexWrap: 'wrap' }}
    >
      <TextField
        label="File Name"
        required
        autoFocus
        value={name}
        onChange={(event) => {
          setName(event.target.value)
          setError(undefined)
        }}
        error={error}
        sx={{ flex: '1 1 220px' }}
        slotProps={{
          htmlInput: { maxLength: 250 },
          input: { endAdornment: <InputAdornment position="end">{extension}</InputAdornment> },
        }}
      />
      <Box sx={{ display: 'flex', gap: 1, mt: 3 }}>
        <Button variant="outlined" onClick={onDone} disabled={state === 'sending'}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" loading={state === 'sending'}>
          Save
        </Button>
      </Box>
      {state === 'failed' && (
        <Alert severity="error" sx={{ flexBasis: '100%' }}>
          Couldn't rename the file. Check your connection and try again.
        </Alert>
      )}
    </Box>
  )
}
