import CloseIcon from '@mui/icons-material/Close'
import Box from '@mui/material/Box'
import FormControl from '@mui/material/FormControl'
import FormLabel from '@mui/material/FormLabel'
import IconButton from '@mui/material/IconButton'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import Typography from '@mui/material/Typography'
import { useId, type ReactNode } from 'react'
import { FieldLabel } from '../../components/form'
import { radius } from '../../theme'

export interface Tile {
  value: string
  label: string
  /** What the choice looks like. The label says it in words. */
  picture: ReactNode
  onRemove?: () => void
}

export interface TilePickerProps {
  label: string
  tiles: Tile[]
  value: string
  onChange: (value: string) => void
  /** Narrowest a tile gets, in px. */
  tileWidth: number
  /** Below the tiles, e.g. a way to add one. */
  children?: ReactNode
}

/** One choice from a few that are easier to see than to read, like colors. Looks like <RadioCards>. */
export function TilePicker({ label, tiles, value, onChange, tileWidth, children }: TilePickerProps) {
  const name = useId()
  return (
    <FormControl component="fieldset" sx={{ minWidth: 0 }}>
      <FormLabel
        component="legend"
        sx={{
          typography: 'subtitle2',
          color: 'text.primary',
          mb: 0.75,
          '&.Mui-focused': { color: 'text.primary' },
        }}
      >
        <FieldLabel label={label} required />
      </FormLabel>
      <RadioGroup
        name={name}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        sx={{
          display: 'grid',
          gap: 1.5,
          gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${tileWidth}px), 1fr))`,
        }}
      >
        {tiles.map((tile) => {
          const selected = tile.value === value
          return (
            <Box key={tile.value} sx={{ position: 'relative', minWidth: 0 }}>
              <Box
                component="label"
                sx={(theme) => ({
                  display: 'block',
                  overflow: 'hidden',
                  border: 1,
                  borderColor: selected ? 'st.accentLine' : 'st.line',
                  borderRadius: `${radius.card}px`,
                  bgcolor: selected ? 'st.selected' : 'background.paper',
                  cursor: 'pointer',
                  '&:hover': { borderColor: 'st.accentLine', bgcolor: 'st.selected' },
                  '&:has(input:focus-visible)': {
                    outline: `3px solid ${(theme.vars ?? theme).palette.st.focus}`,
                    outlineOffset: 2,
                  },
                })}
              >
                <Box aria-hidden>{tile.picture}</Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1.25 }}>
                  <Radio value={tile.value} color="secondary" disableRipple sx={{ p: 0 }} />
                  <Typography variant="body2" component="span" noWrap>
                    {tile.label}
                  </Typography>
                </Box>
              </Box>
              {tile.onRemove && (
                <IconButton
                  size="small"
                  aria-label={`Remove ${tile.label}`}
                  onClick={tile.onRemove}
                  sx={{
                    position: 'absolute',
                    top: 4,
                    right: 4,
                    bgcolor: 'background.paper',
                    border: 1,
                    borderColor: 'divider',
                    '&:hover': { bgcolor: 'st.hover' },
                  }}
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
              )}
            </Box>
          )
        })}
      </RadioGroup>
      {children}
    </FormControl>
  )
}
