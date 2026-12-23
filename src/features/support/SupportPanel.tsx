import BugReportOutlined from '@mui/icons-material/BugReportOutlined'
import ChatOutlined from '@mui/icons-material/ChatOutlined'
import CloseIcon from '@mui/icons-material/Close'
import ScreenShareOutlined from '@mui/icons-material/ScreenShareOutlined'
import SmartphoneOutlined from '@mui/icons-material/SmartphoneOutlined'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import ButtonBase from '@mui/material/ButtonBase'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import { useId, type ReactNode } from 'react'
import { useFormSending } from '../../components/form'
import { layout, radius, shadow } from '../../theme'

export interface SupportPanelProps {
  open: boolean
  onClose: () => void
  /** Called once the panel has slid away. */
  onClosed?: () => void
  onChat: () => void
  /** Texts a link to the chat app. The panel shows an error if this fails. */
  onSendChatLink: () => Promise<void>
  onRemoteSupport: () => void
  onReportIssue: () => void
  /** The teams' phone numbers and emails. */
  children: ReactNode
}

/** Slide-in panel with every way to get help. Same choices as the live portal's. */
export function SupportPanel({ open, onClose, onClosed, ...rest }: SupportPanelProps) {
  const titleId = useId()
  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      // What opened the panel may be gone by then, e.g. a menu item. The caller returns the keyboard.
      disableRestoreFocus
      slotProps={{
        transition: { onExited: onClosed },
        paper: {
          role: 'dialog',
          'aria-modal': true,
          'aria-labelledby': titleId,
          sx: {
            width: { xs: '100%', sm: layout.sidePanelWidth },
            boxShadow: shadow.panel,
            backgroundImage: 'none',
          },
        },
      }}
    >
      <PanelBody titleId={titleId} onClose={onClose} {...rest} />
    </Drawer>
  )
}

function PanelBody({
  titleId,
  onClose,
  onChat,
  onSendChatLink,
  onRemoteSupport,
  onReportIssue,
  children,
}: Omit<SupportPanelProps, 'open' | 'onClosed'> & { titleId: string }) {
  const { state, send } = useFormSending()
  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', pl: 2.5, pr: 1.5, pt: 2, pb: 1 }}>
        <Typography id={titleId} variant="h2" sx={{ flex: 1 }}>
          Support
        </Typography>
        <IconButton aria-label="Close" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </Box>
      <Box sx={{ flex: 1, overflowY: 'auto', px: 2.5, pb: 2.5 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Choice
            icon={<ChatOutlined />}
            title="Chat With Our Team"
            detail="Send us a quick message in the portal chat."
            onClick={onChat}
          />
          <Choice
            icon={<ScreenShareOutlined />}
            title="Remote Support"
            detail="Let us see your screen for a while, to help faster."
            onClick={onRemoteSupport}
          />
          <Choice
            icon={<BugReportOutlined />}
            title="Report an Issue"
            detail="Tell us about a problem, with a screenshot or recording."
            onClick={onReportIssue}
          />
          <Button
            variant="outlined"
            startIcon={<SmartphoneOutlined />}
            loading={state === 'sending'}
            loadingPosition="start"
            onClick={() => void send(onSendChatLink)}
          >
            Text Me the Chat App Link
          </Button>
          {state === 'failed' && (
            <Alert severity="error">Couldn't send the link. Check your connection and try again.</Alert>
          )}
        </Box>
        <Typography variant="h2" component="h3" sx={{ mt: 3 }}>
          We're here to help
        </Typography>
        {children}
      </Box>
    </>
  )
}

interface ChoiceProps {
  icon: ReactNode
  title: string
  detail: string
  onClick: () => void
}

function Choice({ icon, title, detail, onClick }: ChoiceProps) {
  return (
    <ButtonBase
      onClick={onClick}
      sx={{
        justifyContent: 'flex-start',
        gap: 1.5,
        p: 2,
        textAlign: 'left',
        border: 1,
        borderColor: 'divider',
        borderRadius: `${radius.card}px`,
        '&:hover, &.Mui-focusVisible': { borderColor: 'st.accentLine', bgcolor: 'st.selected' },
      }}
    >
      <Box component="span" sx={{ display: 'flex', color: 'secondary.main' }}>
        {icon}
      </Box>
      <span>
        <Box component="span" sx={{ display: 'block', typography: 'h3' }}>
          {title}
        </Box>
        <Box component="span" sx={{ display: 'block', typography: 'body2', color: 'text.secondary' }}>
          {detail}
        </Box>
      </span>
    </ButtonBase>
  )
}
