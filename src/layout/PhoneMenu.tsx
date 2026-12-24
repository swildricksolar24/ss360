import Close from '@mui/icons-material/Close'
import MenuIcon from '@mui/icons-material/Menu'
import Box from '@mui/material/Box'
import Dialog from '@mui/material/Dialog'
import IconButton from '@mui/material/IconButton'
import { useState } from 'react'
import { headerButtonSx } from '../app/headerButton'
import { Logo } from '../components/Logo'
import { layout } from '../theme'
import { MainSections } from './MainSections'
import { MenuSearchBox } from './MenuSearch'
import { SectionNav, type SectionMenu } from './SectionNav'

/**
 * Phones and small tablets: a ☰ button that opens every menu in one full-screen window, with names.
 * What is open (an account, Settings) comes first, then the portal's sections.
 */
export function PhoneMenu({ section }: { section?: SectionMenu }) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <>
      <IconButton
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        sx={headerButtonSx}
      >
        <MenuIcon />
      </IconButton>
      <Dialog
        fullScreen
        open={open}
        onClose={close}
        slotProps={{ paper: { 'aria-label': 'Menu', elevation: 0 } }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0,
            height: layout.topBarHeight,
            px: 2,
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <Logo />
          <IconButton aria-label="Close menu" onClick={close} sx={headerButtonSx}>
            <Close />
          </IconButton>
        </Box>
        <Box
          // Opening a page closes the menu.
          onClick={(event) => (event.target as HTMLElement).closest('a') && close()}
          sx={{ overflowY: 'auto', p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}
        >
          <MenuSearchBox onDone={close} />
          {section && <SectionNav menu={section} form="list" />}
          <Box component="nav" aria-label="Main">
            <MainSections />
          </Box>
        </Box>
      </Dialog>
    </>
  )
}
