import InsertDriveFileOutlined from '@mui/icons-material/InsertDriveFileOutlined'
import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import Link from '@mui/material/Link'
import { useState } from 'react'
import type { ChatFile } from '../../api/types'
import { LargePicture } from '../../components/data'
import { formatSize } from '../../components/form'
import { layout, radius } from '../../theme'

const mediaSx = {
  display: 'block',
  width: '100%',
  height: layout.chatPictureHeight,
  objectFit: 'cover',
  borderRadius: `${radius.control}px`,
} as const

/** A picture that opens larger. */
function ChatPicture({ file }: { file: ChatFile }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <ButtonBase
        aria-label={`View ${file.name}`}
        onClick={() => setOpen(true)}
        sx={{ width: '100%', borderRadius: `${radius.control}px` }}
      >
        <Box component="img" src={file.url} alt="" sx={mediaSx} />
      </ButtonBase>
      <LargePicture
        open={open}
        title={file.name}
        url={file.url}
        alt={file.name}
        onClose={() => setOpen(false)}
      />
    </>
  )
}

/** A file sent in the chat: pictures, videos and recordings show or play there, others download. */
export function ChatFileView({ file }: { file: ChatFile }) {
  if (file.kind === 'image') return <ChatPicture file={file} />
  if (file.kind === 'video')
    return <Box component="video" src={file.url} controls aria-label={file.name} sx={mediaSx} />
  if (file.kind === 'audio')
    return (
      <Box
        component="audio"
        src={file.url}
        controls
        aria-label={file.name}
        sx={{ display: 'block', width: '100%' }}
      />
    )
  return (
    <Link
      href={file.url}
      download={file.name}
      underline="hover"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        px: 1.25,
        py: 1,
        border: 1,
        borderColor: 'st.line',
        borderRadius: `${radius.control}px`,
        bgcolor: 'background.paper',
        typography: 'body2',
      }}
    >
      <InsertDriveFileOutlined fontSize="small" aria-hidden />
      <Box component="span" sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
        {file.name}
      </Box>
      <Box component="span" sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>
        {formatSize(file.size)}
      </Box>
    </Link>
  )
}
