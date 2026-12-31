import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'

export interface NameListProps {
  /** What they are, for screen readers, e.g. "Accounts". */
  label: string
  items: { id: string; name: string }[]
}

/** The records an action will change, by name and number. Scrolls when there are many. */
export function NameList({ label, items }: NameListProps) {
  return (
    <Box
      component="ul"
      aria-label={label}
      // Scrolls, so it has to be reachable from the keyboard.
      tabIndex={0}
      sx={{ m: 0, p: 0, listStyle: 'none', maxHeight: 168, overflowY: 'auto', flexShrink: 0 }}
    >
      {items.map(({ id, name }) => (
        <Box
          key={id}
          component="li"
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 1.5,
            py: 0.75,
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <Typography variant="body2">{name}</Typography>
          <Typography variant="body2" color="textSecondary">
            {id}
          </Typography>
        </Box>
      ))}
    </Box>
  )
}
