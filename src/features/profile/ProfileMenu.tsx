import CampaignOutlined from '@mui/icons-material/CampaignOutlined'
import ChatOutlined from '@mui/icons-material/ChatOutlined'
import Check from '@mui/icons-material/Check'
import HeadsetMicOutlined from '@mui/icons-material/HeadsetMicOutlined'
import Logout from '@mui/icons-material/Logout'
import SettingsOutlined from '@mui/icons-material/SettingsOutlined'
import UnfoldMore from '@mui/icons-material/UnfoldMore'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Divider from '@mui/material/Divider'
import ButtonBase from '@mui/material/ButtonBase'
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
import { menuModes, setMenuMode, useMenuMode } from '../../layout/menus'
import { radius, size, textStyle } from '../../theme'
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
  /** bar: a picture in the top bar. card: with their name, in the left menu. icon: in the menu as icons. */
  form?: 'bar' | 'card' | 'icon'
}

/**
 * The signed-in person's menu, in the left menu, or last in the top bar on phones. Same choices as the live portal's: their name
 * and email, Settings, Support, Software Update and Sign Out. In the left menu it
 * also says how that menu shows.
 */
export function ProfileMenu({ user, onSupport, onChat, unread = 0, form = 'bar' }: ProfileMenuProps) {
  const phone = useMediaQuery((theme: Theme) => theme.breakpoints.down('sm'))
  const navigate = useNavigate()
  const mode = useMenuMode()
  const card = form === 'card'
  const side = form === 'bar' ? 'right' : 'left'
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
      <Tooltip title={card ? '' : 'Your profile'} placement={form === 'icon' ? 'right' : 'bottom'}>
        <ButtonBase
          ref={setButton}
          id="profile-button"
          aria-label={`Your profile${phone ? unreadText(unread) : ''}`}
          aria-haspopup="menu"
          aria-controls={open ? 'profile-menu' : undefined}
          aria-expanded={open ? 'true' : undefined}
          onClick={() => setOpen(true)}
          sx={{
            position: 'relative',
            flexShrink: 0,
            '&:focus-visible': {
              outline: 3,
              outlineStyle: 'solid',
              outlineColor: 'st.focus',
              outlineOffset: 2,
            },
            ...(card
              ? {
                  gap: 1.25,
                  width: '100%',
                  p: 1,
                  justifyContent: 'flex-start',
                  textAlign: 'left',
                  border: 1,
                  borderColor: 'divider',
                  borderRadius: `${radius.card}px`,
                  bgcolor: 'background.paper',
                  '&:hover': { bgcolor: 'action.hover' },
                }
              : { width: size.control, height: size.control, borderRadius: `${radius.pill}px` }),
          }}
        >
          <Avatar
            src={user.photo}
            // The button already says what it is.
            alt=""
            sx={{
              ...textStyle.label,
              width: form === 'bar' ? size.control : size.controlSmall,
              height: form === 'bar' ? size.control : size.controlSmall,
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
            }}
          >
            {initials(user.name ?? user.email)}
          </Avatar>
          {card && (
            <>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography noWrap sx={textStyle.label}>
                  {user.name ?? user.email}
                </Typography>
                <Typography noWrap color="textSecondary" sx={textStyle.tiny}>
                  {user.role}
                </Typography>
              </Box>
              <UnfoldMore fontSize="small" sx={{ color: 'text.secondary' }} />
            </>
          )}
          {phone && unread > 0 && <CornerBadge count={unread} />}
        </ButtonBase>
      </Tooltip>

      <Popover
        open={open}
        anchorEl={button}
        onClose={() => setOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: side }}
        transformOrigin={{ vertical: 'top', horizontal: side }}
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
          {form !== 'bar' && <Divider component="li" />}
          {form !== 'bar' && (
            <Box
              component="li"
              role="presentation"
              sx={{ ...textStyle.menuHeading, color: 'text.secondary', px: 2, py: 0.5 }}
            >
              Left menu
            </Box>
          )}
          {form !== 'bar' &&
            menuModes.map(({ value, label }) => (
              <MenuItem
                key={value}
                role="menuitemradio"
                aria-checked={mode === value}
                onClick={() => {
                  setOpen(false)
                  setMenuMode(value)
                }}
              >
                <ListItemIcon>{mode === value && <Check fontSize="small" />}</ListItemIcon>
                <ListItemText primary={label} />
              </MenuItem>
            ))}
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
