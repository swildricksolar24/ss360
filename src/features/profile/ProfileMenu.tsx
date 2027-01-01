import CampaignOutlined from '@mui/icons-material/CampaignOutlined'
import Check from '@mui/icons-material/Check'
import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined'
import ExpandMore from '@mui/icons-material/ExpandMore'
import HeadsetMicOutlined from '@mui/icons-material/HeadsetMicOutlined'
import LightModeOutlined from '@mui/icons-material/LightModeOutlined'
import Logout from '@mui/icons-material/Logout'
import SettingsOutlined from '@mui/icons-material/SettingsOutlined'
import ViewQuiltOutlined from '@mui/icons-material/ViewQuiltOutlined'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import Divider from '@mui/material/Divider'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import ListSubheader from '@mui/material/ListSubheader'
import MenuItem from '@mui/material/MenuItem'
import MenuList from '@mui/material/MenuList'
import Popover from '@mui/material/Popover'
import Switch from '@mui/material/Switch'
import Tooltip from '@mui/material/Tooltip'
import { useColorScheme, type Theme } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useResolvedMode } from '../../app/useResolvedMode'
import { menuModes, setMenuMode, useMenuMode } from '../../layout/useMenuMode'
import { initials } from '../../lib/initials'
import { motion, radius, size, textStyle } from '../../theme'
import { sampleAccounts } from '../auth/sampleAccounts'
import { rememberUser, type SignedInUser } from '../auth/signedInUser'
import { setNewLayout, useNewLayout } from '../proposals/useNewLayout'
import { SoftwareUpdatesDialog } from './SoftwareUpdatesDialog'

export interface ProfileMenuProps {
  user: SignedInUser
  /** Opens the Support panel. Gets the button to return the keyboard to afterwards. */
  onSupport: (button: HTMLElement) => void
  /** The left menu is icons only: just the picture, with its name in a tooltip. */
  collapsed?: boolean
}

/**
 * The signed-in person's card under the logo in the left menu, from House Cue: their picture, name and
 * role. It opens light or dark mode, the live portal's choices (their name and email, Settings,
 * Support, Software Update and Sign Out), the proposals' New Layout, how the left menu shows on a computer, and the prototype's
 * sample profiles: click one to be signed in as them, as House Cue's account list does.
 */
export function ProfileMenu({ user, onSupport, collapsed = false }: ProfileMenuProps) {
  const computer = useMediaQuery((theme: Theme) => theme.breakpoints.up('md'))
  const navigate = useNavigate()
  const mode = useMenuMode()
  const newLayout = useNewLayout()
  const [button, setButton] = useState<HTMLButtonElement | null>(null)
  const [open, setOpen] = useState(false)
  const [updates, setUpdates] = useState(false)
  const { setMode } = useColorScheme()
  const dark = useResolvedMode() === 'dark'
  const queryClient = useQueryClient()

  /** As the login page does: who they are, a fresh start for the data, then their dashboard. */
  function signInAs(email: string) {
    setOpen(false)
    if (email === user.email) return
    rememberUser(email)
    queryClient.clear()
    void navigate('/dashboard')
  }

  const heading = (text: string) => [
    <Divider key={`${text}-line`} component="li" />,
    <ListSubheader key={text} sx={{ ...textStyle.menuHeading, lineHeight: '32px', bgcolor: 'transparent' }}>
      {text}
    </ListSubheader>,
  ]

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

  const avatar = (
    <Avatar
      src={user.photo}
      // The button already says who it is.
      alt=""
      sx={{
        ...textStyle.label,
        width: size.menuAvatar,
        height: size.menuAvatar,
        bgcolor: 'primary.main',
        color: 'primary.contrastText',
      }}
    >
      {initials(user.name ?? user.email)}
    </Avatar>
  )

  return (
    <>
      <Tooltip title={collapsed ? 'Your profile' : ''} placement="right">
        <ButtonBase
          ref={setButton}
          id="profile-button"
          aria-label="Your profile"
          aria-haspopup="menu"
          aria-controls={open ? 'profile-menu' : undefined}
          aria-expanded={open ? 'true' : undefined}
          onClick={() => setOpen(true)}
          sx={{
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'flex-start',
            gap: 1,
            width: collapsed ? size.menuIcon : '100%',
            minHeight: collapsed ? size.menuIcon : size.control + 8,
            alignSelf: collapsed ? 'center' : 'stretch',
            px: collapsed ? 0 : 1,
            textAlign: 'left',
            borderRadius: `${radius.card}px`,
            border: collapsed ? 0 : 1,
            borderColor: 'divider',
            bgcolor: collapsed ? 'transparent' : 'background.paper',
            '&:hover, &[aria-expanded="true"]': { bgcolor: 'st.selected' },
            '&.Mui-focusVisible': {
              outline: 3,
              outlineStyle: 'solid',
              outlineColor: 'st.focus',
              outlineOffset: 2,
            },
          }}
        >
          {avatar}
          {!collapsed && (
            <>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography
                  component="span"
                  sx={{
                    ...textStyle.label,
                    display: 'block',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {user.name ?? user.email}
                </Typography>
                <Typography
                  component="span"
                  sx={{
                    ...textStyle.tiny,
                    display: 'block',
                    color: 'text.secondary',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {user.role}
                </Typography>
              </Box>
              <ExpandMore
                fontSize="small"
                aria-hidden
                sx={{
                  color: 'text.secondary',
                  transition: `transform ${motion.menu}ms ease`,
                  transform: open ? 'rotate(180deg)' : 'none',
                  '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
                }}
              />
            </>
          )}
        </ButtonBase>
      </Tooltip>

      <Popover
        open={open}
        anchorEl={button}
        onClose={() => setOpen(false)}
        anchorOrigin={
          collapsed ? { vertical: 'top', horizontal: 'right' } : { vertical: 'bottom', horizontal: 'left' }
        }
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{ paper: { sx: { mt: collapsed ? 0 : 1, ml: collapsed ? 1 : 0, width: 260 } } }}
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
          {item('Support', <HeadsetMicOutlined fontSize="small" />, () => button && onSupport(button))}
          {/* As on live, a DRM has no Settings. */}
          {user.role !== 'DRM' &&
            item('Settings', <SettingsOutlined fontSize="small" />, () => void navigate('/settings'))}
          {/* Whichever mode isn't on. */}
          {item(
            dark ? 'Light Mode' : 'Dark Mode',
            dark ? <LightModeOutlined fontSize="small" /> : <DarkModeOutlined fontSize="small" />,
            () => setMode(dark ? 'light' : 'dark'),
          )}
          {item('Software Update', <CampaignOutlined fontSize="small" />, () => setUpdates(true))}
          {/* How proposals open. */}
          <MenuItem
            role="menuitemcheckbox"
            aria-checked={newLayout}
            onClick={() => {
              setOpen(false)
              setNewLayout(!newLayout)
            }}
          >
            <ListItemIcon>
              <ViewQuiltOutlined fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="New Layout" />
            {/* Only shows it: the whole row is the switch. */}
            <Switch
              checked={newLayout}
              tabIndex={-1}
              aria-hidden
              sx={{ pointerEvents: 'none', my: -1, mr: -1 }}
              slotProps={{ input: { tabIndex: -1, 'aria-hidden': true } }}
            />
          </MenuItem>
          {/* Phones and small tablets always have the icons, so there's nothing to pick there. */}
          {computer && [
            ...heading('Side Menu'),
            ...menuModes.map((m) => (
              <MenuItem
                key={m.value}
                role="menuitemradio"
                aria-checked={mode === m.value}
                onClick={() => setMenuMode(m.value)}
              >
                <ListItemIcon>{mode === m.value && <Check fontSize="small" />}</ListItemIcon>
                <ListItemText primary={m.label} />
              </MenuItem>
            )),
          ]}
          {/* Prototype only: the made-up sample profiles, until real sign-in is connected. */}
          {heading('Sign In As')}
          {sampleAccounts.map((a) => (
            <MenuItem
              key={a.email}
              role="menuitemradio"
              aria-checked={a.email === user.email}
              onClick={() => signInAs(a.email)}
            >
              <ListItemIcon>
                <Avatar
                  alt=""
                  sx={{
                    ...textStyle.tiny,
                    width: size.menuProfileAvatar,
                    height: size.menuProfileAvatar,
                    bgcolor: a.email === user.email ? 'primary.main' : 'st.selected',
                    color: a.email === user.email ? 'primary.contrastText' : 'text.primary',
                  }}
                >
                  {initials(a.name)}
                </Avatar>
              </ListItemIcon>
              <ListItemText primary={a.name} secondary={a.role} />
              {a.email === user.email && <Check fontSize="small" sx={{ color: 'secondary.main' }} />}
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
