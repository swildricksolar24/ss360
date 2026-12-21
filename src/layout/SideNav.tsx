import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { NavLink } from 'react-router'
import { sections } from '../app/navigation'
import { layout, radius } from '../theme'

/** Icon-over-label sidebar. The active section is a quiet green tile (Round 12). */
export function SideNav() {
  return (
    <Box
      component="nav"
      aria-label="Main"
      sx={{
        width: layout.sideNavWidth,
        flexShrink: 0,
        bgcolor: 'background.paper',
        borderRight: 1,
        borderColor: 'divider',
        py: 2,
        px: 1.25,
        display: 'flex',
        flexDirection: 'column',
        gap: 0.5,
        overflowY: 'auto',
      }}
    >
      {sections.map(({ id, label, path, icon: Icon }) => (
        <Box
          key={id}
          component={NavLink}
          to={path}
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 0.75,
            py: 1.25,
            px: 0.5,
            borderRadius: `${radius.control}px`,
            textDecoration: 'none',
            color: 'text.primary',
            '&:hover': { bgcolor: 'action.hover' },
            '&.active': { bgcolor: 'st.selected', color: 'secondary.main' },
            '&:focus-visible': { outline: 2, outlineColor: 'primary.main', outlineOffset: 2 },
          }}
        >
          <Icon fontSize="medium" />
          <Typography variant="subtitle2" component="span">
            {label}
          </Typography>
        </Box>
      ))}
    </Box>
  )
}
