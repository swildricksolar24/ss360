import Box from '@mui/material/Box'
import { NavLink } from 'react-router'
import { sections } from '../app/navigation'
import { Logo } from '../components/Logo'
import { layout, radius, size, textStyle } from '../theme'

/**
 * Round 12 left menu: the logo at the top, then icon-and-label items. The current section is
 * tinted green. On phones and small tablets it narrows to icons only.
 */
export function SideNav() {
  return (
    <Box
      component="nav"
      aria-label="Main"
      sx={{
        width: { xs: layout.sideNavCollapsedWidth, md: layout.sideNavWidth },
        flexShrink: 0,
        height: '100%',
        overflowY: 'auto',
        p: 1.5,
        bgcolor: 'st.rail',
        borderRight: 1,
        borderColor: 'divider',
        display: 'flex',
        flexDirection: 'column',
        gap: 0.25,
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: { xs: 'center', md: 'flex-start' },
          height: 52,
          px: { xs: 0, md: 1 },
          mb: 1,
        }}
      >
        <Box sx={{ display: { xs: 'none', md: 'block' } }}>
          <Logo />
        </Box>
        <Box sx={{ display: { xs: 'block', md: 'none' } }}>
          <Logo showName={false} />
        </Box>
      </Box>

      {sections.map(({ id, label, path, icon: Icon }) => (
        <Box
          key={id}
          component={NavLink}
          to={path}
          aria-label={label}
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: { xs: 'center', md: 'flex-start' },
            gap: 1.25,
            minHeight: size.control,
            px: 1.25,
            borderRadius: `${radius.card}px`,
            ...textStyle.button,
            fontSize: 15,
            color: 'st.soft',
            textDecoration: 'none',
            whiteSpace: 'nowrap',
            '& svg': { color: 'st.muted' },
            '&:hover': { bgcolor: 'st.selected' },
            '&.active': { bgcolor: 'st.selected', color: 'text.primary', fontWeight: 600 },
            '&.active svg': { color: 'secondary.main' },
            '&:focus-visible': {
              outline: 3,
              outlineStyle: 'solid',
              outlineColor: 'st.focus',
              outlineOffset: 2,
            },
          }}
        >
          <Icon fontSize="small" />
          <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>
            {label}
          </Box>
        </Box>
      ))}
    </Box>
  )
}
