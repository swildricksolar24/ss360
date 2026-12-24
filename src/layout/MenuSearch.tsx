import Search from '@mui/icons-material/Search'
import Autocomplete from '@mui/material/Autocomplete'
import Box from '@mui/material/Box'
import InputAdornment from '@mui/material/InputAdornment'
import Popover from '@mui/material/Popover'
import TextField from '@mui/material/TextField'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useAccounts } from '../api/accounts'
import { useOrders } from '../api/orders'
import { useProposals } from '../api/proposals'
import { useSites } from '../api/sites'
import { sectionsFor } from '../app/navigation'
import { useRole } from '../features/auth/signedInUser'
import { accountPath, orderLinkPath, proposalPath } from '../lib/paths'
import { layout, textStyle } from '../theme'
import { MenuTool } from './MenuTool'

interface Result {
  key: string
  kind: 'Page' | 'Account' | 'Site' | 'Proposal' | 'Order'
  label: string
  /** A second line, which is searched too. */
  detail?: string
  to: string
}

const mostResults = 8

/** Everything the search can open: the menu's pages, then the records this person can see. */
function useResults(): Result[] {
  const role = useRole()
  const accounts = useAccounts().data ?? []
  const sites = useSites().data ?? []
  const proposals = useProposals().data ?? []
  const orders = useOrders().data ?? []
  return [
    ...sectionsFor(role).map((s): Result => ({
      key: `page ${s.id}`,
      kind: 'Page',
      label: s.label,
      to: s.path,
    })),
    ...accounts.map((a): Result => ({
      key: `account ${a.accountNumber}`,
      kind: 'Account',
      label: a.name,
      detail: [a.accountNumber, a.phone].filter(Boolean).join(' · '),
      to: accountPath(a.accountNumber, 'details'),
    })),
    ...sites.map((s): Result => ({
      key: `site ${s.siteNumber}`,
      kind: 'Site',
      label: s.address,
      detail: s.siteNumber,
      to: accountPath(s.accountNumber, 'details', s.siteNumber),
    })),
    ...proposals.map((p): Result => ({
      key: `proposal ${p.proposalNumber}`,
      kind: 'Proposal',
      label: p.proposalName,
      detail: p.proposalNumber,
      to: proposalPath(p),
    })),
    ...orders.map((o): Result => ({
      key: `order ${o.proposalNumber}`,
      kind: 'Order',
      label: `Order ${o.proposalNumber}`,
      detail: o.orderStatus,
      to: orderLinkPath(o, 'overview'),
    })),
  ]
}

/** The search box: type part of a name, address, phone or number, and pick what to open. */
export function MenuSearchBox({ onDone, autoFocus = false }: { onDone: () => void; autoFocus?: boolean }) {
  const navigate = useNavigate()
  const results = useResults()
  const [typed, setTyped] = useState('')
  const wanted = typed.trim().toLowerCase()
  return (
    <Autocomplete
      autoHighlight
      forcePopupIcon={false}
      clearIcon={null}
      value={null}
      noOptionsText="No matches"
      open={wanted !== ''}
      options={results}
      inputValue={typed}
      onInputChange={(_, text, reason) => reason === 'input' && setTyped(text)}
      getOptionLabel={(option) => option.label}
      getOptionKey={(option) => option.key}
      filterOptions={(options) =>
        options
          .filter((o) => `${o.label} ${o.detail ?? ''}`.toLowerCase().includes(wanted))
          .slice(0, mostResults)
      }
      onChange={(_, picked) => {
        if (!picked) return
        onDone()
        void navigate(picked.to)
      }}
      renderOption={({ key, ...props }, option) => (
        <Box component="li" key={key} {...props}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ ...textStyle.label, overflowWrap: 'anywhere' }}>{option.label}</Box>
            {option.detail && (
              <Box sx={{ ...textStyle.tiny, fontWeight: 400, color: 'text.secondary' }}>{option.detail}</Box>
            )}
          </Box>
          <Box sx={{ ...textStyle.tiny, color: 'text.secondary', pl: 1.5 }}>{option.kind}</Box>
        </Box>
      )}
      renderInput={(params) => (
        <TextField
          {...params}
          autoFocus={autoFocus}
          placeholder="Search"
          slotProps={{
            ...params.slotProps,
            input: {
              ...params.slotProps.input,
              startAdornment: (
                <InputAdornment position="start">
                  <Search fontSize="small" />
                </InputAdornment>
              ),
            },
            htmlInput: {
              ...params.slotProps.htmlInput,
              'aria-label': 'Search pages, accounts, sites, proposals and orders',
            },
          }}
        />
      )}
    />
  )
}

/** The left menu's search button, and the box it opens beside it. */
export function MenuSearch({ folded }: { folded: boolean }) {
  const [button, setButton] = useState<HTMLElement | null>(null)
  const close = () => setButton(null)
  return (
    <>
      <MenuTool
        label="Search"
        aria-haspopup="dialog"
        aria-expanded={button !== null}
        onClick={(event) => setButton(event.currentTarget)}
      >
        <Search fontSize="small" />
      </MenuTool>
      <Popover
        open={button !== null}
        anchorEl={button}
        onClose={close}
        anchorOrigin={
          folded ? { vertical: 'top', horizontal: 'right' } : { vertical: 'bottom', horizontal: 'left' }
        }
        slotProps={{
          paper: {
            role: 'dialog',
            'aria-label': 'Search',
            sx: { width: layout.menuSearchWidth, p: 1.5, ...(folded ? { ml: 1 } : { mt: 0.75 }) },
          },
        }}
      >
        <MenuSearchBox autoFocus onDone={close} />
      </Popover>
    </>
  )
}
