import CampaignOutlined from '@mui/icons-material/CampaignOutlined'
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
import Typography from '@mui/material/Typography'
import { useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useNotYetBuilt } from '../../components/data'
import { size, textStyle } from '../../theme'
import type { SignedInUser } from '../auth/signedInUser'
import { SoftwareUpdatesDialog } from './SoftwareUpdatesDialog'

/** "DD" for Dana Dealer, or the email's first letter when there is no name. */
function initials({ name, email }: SignedInUser) {
  const words = (name ?? email).split(' ')
  return [words[0], words.length > 1 ? words.at(-1)! : '']
    .map((word) => word.charAt(0).toUpperCase())
    .join('')
}

/**
 * The signed-in person's menu, last in the top bar. Same choices as the live portal's: their name
 * and email, Settings, Support, Software Update and Sign Out.
 */
export function ProfileMenu({ user }: { user: SignedInUser }) {
  const navigate = useNavigate()
  const button = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [updates, setUpdates] = useState(false)
  const { show, notice } = useNotYetBuilt()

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
          ref={button}
          id="profile-button"
          aria-label="Your profile"
          aria-haspopup="menu"
          aria-controls={open ? 'profile-menu' : undefined}
          aria-expanded={open ? 'true' : undefined}
          onClick={() => setOpen(true)}
          sx={{ p: 0, width: size.control, height: size.control }}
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
            {initials(user)}
          </Avatar>
        </IconButton>
      </Tooltip>

      <Popover
        open={open}
        anchorEl={() => button.current}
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
          {item('Settings', <SettingsOutlined fontSize="small" />, () => void navigate('/settings'))}
          {item('Support', <HeadsetMicOutlined fontSize="small" />, () => show('Support'))}
          {item('Software Update', <CampaignOutlined fontSize="small" />, () => setUpdates(true))}
          <Divider component="li" />
          {item('Sign Out', <Logout fontSize="small" />, () => void navigate('/login'))}
        </MenuList>
      </Popover>
      <SoftwareUpdatesDialog
        open={updates}
        onClose={() => setUpdates(false)}
        onClosed={() => button.current?.focus()}
      />
      {notice}
    </>
  )
}
