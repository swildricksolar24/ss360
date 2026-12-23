import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'

/** Says what the red * next to a label means. */
export function RequiredNote() {
  return (
    <Typography variant="body2" color="textSecondary">
      <Box component="span" sx={{ color: 'error.main' }}>
        *
      </Box>{' '}
      Indicates required field
    </Typography>
  )
}
