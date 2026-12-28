import KeyboardArrowDown from '@mui/icons-material/KeyboardArrowDown'
import Logout from '@mui/icons-material/Logout'
import PersonOutline from '@mui/icons-material/PersonOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Tooltip from '@mui/material/Tooltip'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { headerButtonSx } from '../../app/headerButton'
import { size } from '../../theme'
import { sampleAccounts, type LoginPrefill } from './sampleAccounts'

/**
 * Prototype helper: a "Sign in as" menu beside the light/dark button on the login screen (signed in,
 * the profile menu lists the same profiles). It lists the made-up sample accounts; picking one opens the login
 * form with that account filled in, and you press Sign in yourself. On phones
 * it shrinks to an icon. Remove when real sign-in is connected.
 */
export function HelperMenu() {
  const navigate = useNavigate()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)

  function go(path: string, state?: LoginPrefill) {
    setAnchor(null)
    navigate(path, { state })
  }

  return (
    <>
      <Tooltip title="Prototype helper: sign in as a sample account, no password needed" describeChild>
        <Button
          id="helper-sign-in-button"
          aria-label="Sign in as"
          aria-haspopup="menu"
          aria-controls={anchor ? 'helper-sign-in-menu' : undefined}
          aria-expanded={anchor ? 'true' : undefined}
          onClick={(e) => setAnchor(e.currentTarget)}
          startIcon={<PersonOutline />}
          endIcon={<KeyboardArrowDown />}
          sx={{
            ...headerButtonSx,
            width: 'auto',
            minWidth: size.control,
            px: { xs: 1.25, sm: 1.75 },
            gap: 0,
            color: 'secondary.main',
            '& .MuiButton-startIcon': { mr: { xs: 0, sm: 0.75 }, ml: 0 },
            '& .MuiButton-endIcon': { display: { xs: 'none', sm: 'inherit' }, ml: 0.5 },
          }}
        >
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
            Sign in as
          </Box>
        </Button>
      </Tooltip>

      <Menu
        id="helper-sign-in-menu"
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          list: {
            'aria-labelledby': 'helper-sign-in-button',
            dense: true,
            sx: { py: 1.5, '& .MuiMenuItem-root': { py: 1.25, px: 3 } },
          },
        }}
      >
        {sampleAccounts.map((a) => (
          <MenuItem
            key={a.email}
            onClick={() => go('/login', { prefill: { email: a.email, password: a.password } })}
          >
            <ListItemText primary={`${a.name} · ${a.role}`} secondary={a.email} />
          </MenuItem>
        ))}
        <Divider />
        <MenuItem onClick={() => go('/login')}>
          <ListItemIcon>
            <Logout fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Back to login" />
        </MenuItem>
      </Menu>
    </>
  )
}
