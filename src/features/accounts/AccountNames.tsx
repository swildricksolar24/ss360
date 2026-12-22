import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import type { Account } from '../../api/types'

/** The accounts an action will change, by name and number. Scrolls when there are many. */
export function AccountNames({ accounts }: { accounts: Account[] }) {
  return (
    <Box
      component="ul"
      aria-label="Accounts"
      // Scrolls, so it has to be reachable from the keyboard.
      tabIndex={0}
      sx={{ m: 0, p: 0, listStyle: 'none', maxHeight: 168, overflowY: 'auto', flexShrink: 0 }}
    >
      {accounts.map((a) => (
        <Box
          key={a.accountNumber}
          component="li"
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 2,
            py: 0.75,
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <Typography variant="body2">{a.name}</Typography>
          <Typography variant="body2" color="textSecondary">
            {a.accountNumber}
          </Typography>
        </Box>
      ))}
    </Box>
  )
}
