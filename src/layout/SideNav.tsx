import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { NavLink } from 'react-router'
import { sections } from '../app/navigation'
import { color, layout, radius } from '../theme'

/** Icon-over-label sidebar. The active section is a solid Brand Orange tile. */
export function SideNav() {
  return (
    <Box
      component="nav"
      aria-label="Main"
      sx={{
        width: layout.sideNavWidth,
        flexShrink: 0,
        bgcolor: color.solid.white,
        borderRight: `1px solid ${color.gray[200]}`,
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
            borderRadius: `${radius.md}px`,
            textDecoration: 'none',
            color: color.gray[800],
            '&:hover': { bgcolor: color.gray[100] },
            '&.active': { bgcolor: color.brandOrange[1000], color: color.solid.white },
            '&:focus-visible': { outline: `2px solid ${color.brandSlate[1000]}`, outlineOffset: 2 },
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
