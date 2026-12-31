import CloseIcon from '@mui/icons-material/Close'
import DownloadIcon from '@mui/icons-material/FileDownloadOutlined'
import ImageIcon from '@mui/icons-material/ImageOutlined'
import FileIcon from '@mui/icons-material/InsertDriveFileOutlined'
import PlayIcon from '@mui/icons-material/PlayCircleOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import { useId } from 'react'
import type { Resource } from '../../api/types'
import { formatDate } from '../../lib/format'
import { radius } from '../../theme'
import { canDownload } from './resourceFiles'

export interface ResourcePreviewDialogProps {
  resource: Resource
  open: boolean
  onClose: () => void
  onDownload: () => void
}

/** Shows a file without leaving the page. The prototype has no real files, so it says so instead. */
export function ResourcePreviewDialog({ resource, open, onClose, onDownload }: ResourcePreviewDialogProps) {
  const titleId = useId()
  const Icon =
    resource.fileFormat === 'Video' ? PlayIcon : resource.fileFormat === 'Image' ? ImageIcon : FileIcon
  return (
    <Dialog open={open} onClose={onClose} aria-labelledby={titleId} fullWidth maxWidth="sm">
      <Box sx={{ display: 'flex', alignItems: 'center', pr: 2 }}>
        <DialogTitle id={titleId} sx={{ flex: 1 }}>
          {resource.title}
        </DialogTitle>
        <IconButton aria-label="Close" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </Box>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Typography color="textSecondary">
          {resource.fileFormat}, uploaded {formatDate(resource.uploadDate)}
        </Typography>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 1.5,
            px: 2,
            py: 8,
            textAlign: 'center',
            bgcolor: 'background.default',
            borderRadius: `${radius.control}px`,
          }}
        >
          <Icon fontSize="large" color="secondary" />
          <Typography>
            This is a sample. The real file will show here once the portal is connected.
          </Typography>
        </Box>
      </DialogContent>
      {canDownload(resource) && (
        <DialogActions>
          <Button variant="contained" startIcon={<DownloadIcon />} onClick={onDownload}>
            Download
          </Button>
        </DialogActions>
      )}
    </Dialog>
  )
}
