import SearchIcon from '@mui/icons-material/Search'
import Autocomplete from '@mui/material/Autocomplete'
import Box from '@mui/material/Box'
import InputAdornment from '@mui/material/InputAdornment'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useChatLinks } from '../../api/chat'
import { layout } from '../../theme'

/** Live's search on the DRM's dashboard: finds accounts, sites and proposals, and opens the one picked. */
export function RecordSearch() {
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const search = text.trim()
  const { data, isFetching, isError } = useChatLinks(search || null)
  return (
    <Autocomplete
      size="small"
      sx={{ maxWidth: layout.dashboardSearchMaxWidth }}
      forcePopupIcon={false}
      open={open && search !== ''}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      value={null}
      inputValue={text}
      onInputChange={(_, typed) => setText(typed)}
      options={search && data ? data : []}
      // What comes back already matches.
      filterOptions={(all) => all}
      groupBy={(found) => found.group}
      getOptionLabel={(found) => found.label}
      getOptionKey={(found) => found.label}
      onChange={(_, found) => found && void navigate(found.to)}
      loading={isFetching}
      loadingText="Searching…"
      noOptionsText={isError ? "Couldn't search. Check your connection and try again." : 'Nothing found'}
      renderOption={({ key, ...props }, found) => (
        <Box component="li" key={key} {...props}>
          <Box sx={{ minWidth: 0 }}>
            <Typography>{found.label}</Typography>
            <Typography variant="body2" color="textSecondary">
              {found.detail}
            </Typography>
          </Box>
        </Box>
      )}
      renderInput={(params) => (
        <TextField
          {...params}
          placeholder="Search accounts, sites and proposals"
          slotProps={{
            ...params.slotProps,
            htmlInput: {
              ...params.slotProps.htmlInput,
              'aria-label': 'Search accounts, sites and proposals',
            },
            input: {
              ...params.slotProps.input,
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
      )}
    />
  )
}
