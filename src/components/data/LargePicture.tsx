import CloseIcon from '@mui/icons-material/Close'
import Box from '@mui/material/Box'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import { useId, type ReactNode } from 'react'

export interface LargePictureProps {
  open: boolean
  title: string
  url?: string
  /** What the picture shows. */
  alt?: string
  /** In place of `url`, a drawing made on the page. */
  children?: ReactNode
  onClose: () => void
}

/** A picture in a window of its own, as large as fits. */
export function LargePicture({ open, title, url, alt, children, onClose }: LargePictureProps) {
  const titleId = useId()
  return (
    <Dialog open={open} onClose={onClose} aria-labelledby={titleId} fullWidth maxWidth="xl">
      <Box sx={{ display: 'flex', alignItems: 'center', pr: 2 }}>
        <DialogTitle id={titleId} sx={{ flex: 1, overflowWrap: 'anywhere' }}>
          {title}
        </DialogTitle>
        <IconButton aria-label="Close" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </Box>
      <DialogContent>
        {children ?? <Box component="img" src={url} alt={alt} sx={{ display: 'block', width: '100%' }} />}
      </DialogContent>
    </Dialog>
  )
}
