import SearchIcon from '@mui/icons-material/Search'
import Autocomplete from '@mui/material/Autocomplete'
import Box from '@mui/material/Box'
import InputAdornment from '@mui/material/InputAdornment'
import Popover from '@mui/material/Popover'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState, type MouseEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useChatLinks } from '../api/chat'
import { sectionsFor } from '../app/navigation'
import type { Role } from '../features/auth/sampleAccounts'
import { layout } from '../theme'

interface Found {
  group: string
  label: string
  detail?: string
  to: string
}

/** The pages a role can open, to find by name. */
function pagesFor(role: Role): Found[] {
  const pages = sectionsFor(role).map((s) => ({ group: 'Pages', label: s.label, to: s.path }))
  // As on live, a DRM has no Settings.
  return role === 'DRM' ? pages : [...pages, { group: 'Pages', label: 'Settings', to: '/settings' }]
}

/** What the menu's own Global Search row needs to open the box. */
export interface SearchTriggerProps {
  onClick: (event: MouseEvent<HTMLElement>) => void
  'aria-haspopup': 'dialog'
  'aria-expanded': boolean
}

export interface MenuSearchProps {
  role: Role
  /** The row that opens it, drawn by the menu so it looks like its other rows. */
  children: (trigger: SearchTriggerProps) => ReactNode
}

/**
 * The left menu's Global Search, from House Cue: a row under the profile card that opens a box beside
 * the menu. It shows just the box until something is typed, then finds the menu's pages, and the accounts, sites and proposals the signed-in person can see. Picking one
 * opens it; ↑ ↓ move, Enter opens, Esc or a click outside closes it.
 */
export function MenuSearch({ role, children }: MenuSearchProps) {
  const navigate = useNavigate()
  const [button, setButton] = useState<HTMLElement | null>(null)
  const [text, setText] = useState('')
  const search = text.trim()
  const records = useChatLinks(button && search ? search : null)

  const pages = pagesFor(role).filter((p) => p.label.toLowerCase().includes(search.toLowerCase()))
  // Nothing shows until something is typed: just the box.
  const options: Found[] = search ? [...pages, ...(records.data ?? [])] : []

  function close() {
    setButton(null)
    setText('')
  }

  return (
    <>
      {children({
        onClick: (event) => setButton(event.currentTarget),
        'aria-haspopup': 'dialog',
        'aria-expanded': button !== null,
      })}
      <Popover
        open={button !== null}
        anchorEl={button}
        onClose={close}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{
          paper: {
            role: 'dialog',
            'aria-label': 'Global Search',
            sx: { ml: 1, p: 1.5, width: layout.menuSearchWidth },
          },
        }}
      >
        <Autocomplete
          // The list only opens once something is typed.
          open={search !== ''}
          disablePortal
          autoHighlight
          forcePopupIcon={false}
          value={null}
          inputValue={text}
          onInputChange={(_, typed) => setText(typed)}
          options={options}
          // Pages are matched here, and what the search sends back already matches.
          filterOptions={(all) => all}
          groupBy={(found) => found.group}
          getOptionLabel={(found) => found.label}
          getOptionKey={(found) => `${found.group} ${found.to}`}
          onChange={(_, found) => {
            if (!found) return
            close()
            void navigate(found.to)
          }}
          onClose={(_, reason) => reason === 'escape' && close()}
          loading={records.isFetching && options.length === 0}
          loadingText="Searching…"
          noOptionsText={
            records.isError ? "Couldn't search. Check your connection and try again." : 'Nothing found'
          }
          slotProps={{
            // The list sits in the box, under the search field, instead of floating.
            popper: {
              sx: { position: 'static !important', transform: 'none !important', width: '100% !important' },
            },
            paper: { elevation: 0, sx: { border: 0, mt: 1 } },
            listbox: { sx: { maxHeight: layout.menuSearchListHeight } },
          }}
          renderOption={({ key, ...props }, found) => (
            <Box component="li" key={key} {...props}>
              <Box sx={{ minWidth: 0 }}>
                <Typography>{found.label}</Typography>
                {found.detail && (
                  <Typography variant="body2" color="textSecondary">
                    {found.detail}
                  </Typography>
                )}
              </Box>
            </Box>
          )}
          renderInput={(params) => (
            <TextField
              {...params}
              autoFocus
              size="small"
              placeholder="Search pages, accounts, sites…"
              slotProps={{
                ...params.slotProps,
                htmlInput: { ...params.slotProps.htmlInput, 'aria-label': 'Search pages and records' },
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
      </Popover>
    </>
  )
}
