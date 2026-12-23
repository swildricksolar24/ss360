import CampaignOutlined from '@mui/icons-material/CampaignOutlined'
import ChatOutlined from '@mui/icons-material/ChatOutlined'
import HeadsetMicOutlined from '@mui/icons-material/HeadsetMicOutlined'
import Logout from '@mui/icons-material/Logout'
import SettingsOutlined from '@mui/icons-material/SettingsOutlined'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import MenuItem from '@mui/material/MenuItem'
import MenuList from '@mui/material/MenuList'
import Popover from '@mui/material/Popover'
import Tooltip from '@mui/material/Tooltip'
import type { Theme } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { initials } from '../../lib/initials'
import { size, textStyle } from '../../theme'
import type { SignedInUser } from '../auth/signedInUser'
import { CornerBadge } from '../chat/ChatButton'
import { unreadText } from '../chat/message'
import { SoftwareUpdatesDialog } from './SoftwareUpdatesDialog'

export interface ProfileMenuProps {
  user: SignedInUser
  /** Opens the Support panel. Gets the button to return the keyboard to afterwards. */
  onSupport: (button: HTMLElement) => void
  /**
   * Opens the chat, in the same way. Only on phones, where the top bar has no room for its button. Left
   * out for those who have Chat in the left menu.
   */
  onChat?: (button: HTMLElement) => void
  /** The chat's unread messages. */
  unread?: number
}

/**
 * The signed-in person's menu, last in the top bar. Same choices as the live portal's: their name
 * and email, Settings, Support, Software Update and Sign Out.
 */
export function ProfileMenu({ user, onSupport, onChat, unread = 0 }: ProfileMenuProps) {
  const phone = useMediaQuery((theme: Theme) => theme.breakpoints.down('sm'))
  const navigate = useNavigate()
  const [button, setButton] = useState<HTMLButtonElement | null>(null)
  const [open, setOpen] = useState(false)
  const [updates, setUpdates] = useState(false)

  const item = (label: string, icon: ReactNode, action: () => void) => (
    <MenuItem
      onClick={() => {
        setOpen(false)
        action()
      }}
    >
      <ListItemIcon>{icon}</ListItemIcon>
      <ListItemText primary={label} />
    </MenuItem>
  )

  return (
    <>
      <Tooltip title="Your profile">
        <IconButton
          ref={setButton}
          id="profile-button"
          aria-label={`Your profile${phone ? unreadText(unread) : ''}`}
          aria-haspopup="menu"
          aria-controls={open ? 'profile-menu' : undefined}
          aria-expanded={open ? 'true' : undefined}
          onClick={() => setOpen(true)}
          sx={{ position: 'relative', p: 0, width: size.control, height: size.control }}
        >
          <Avatar
            src={user.photo}
            // The button already says what it is.
            alt=""
            sx={{
              ...textStyle.label,
              width: size.control,
              height: size.control,
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
            }}
          >
            {initials(user.name ?? user.email)}
          </Avatar>
          {phone && unread > 0 && <CornerBadge count={unread} />}
        </IconButton>
      </Tooltip>

      <Popover
        open={open}
        anchorEl={button}
        onClose={() => setOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { mt: 1, width: 260 } } }}
      >
        <Box sx={{ px: 2, pt: 2, pb: 1.5, overflowWrap: 'anywhere' }}>
          {user.name && <Typography variant="h3">{user.name}</Typography>}
          <Typography variant="body2" color="textSecondary">
            {user.email}
          </Typography>
        </Box>
        <Divider />
        <MenuList
          id="profile-menu"
          aria-labelledby="profile-button"
          autoFocusItem={open}
          // Tab leaves a menu, as it does in the app's other menus.
          onKeyDown={(event) => {
            if (event.key !== 'Tab') return
            event.preventDefault()
            setOpen(false)
          }}
          sx={{ py: 1, '& .MuiMenuItem-root': { minHeight: size.control } }}
        >
          {/* As on live, a DRM has no Settings. */}
          {user.role !== 'DRM' &&
            item('Settings', <SettingsOutlined fontSize="small" />, () => void navigate('/settings'))}
          {phone &&
            onChat &&
            item(
              `Chat${unread ? ` (${unread})` : ''}`,
              <ChatOutlined fontSize="small" />,
              () => button && onChat(button),
            )}
          {item('Support', <HeadsetMicOutlined fontSize="small" />, () => button && onSupport(button))}
          {item('Software Update', <CampaignOutlined fontSize="small" />, () => setUpdates(true))}
          <Divider component="li" />
          {item('Sign Out', <Logout fontSize="small" />, () => void navigate('/login'))}
        </MenuList>
      </Popover>
      <SoftwareUpdatesDialog
        open={updates}
        onClose={() => setUpdates(false)}
        onClosed={() => button?.focus()}
      />
    </>
  )
}
