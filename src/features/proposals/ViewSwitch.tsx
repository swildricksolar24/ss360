import TableRowsIcon from '@mui/icons-material/TableRowsOutlined'
import ViewAgendaIcon from '@mui/icons-material/ViewAgendaOutlined'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import type { Theme } from '@mui/material/styles'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useKeptChoice } from '../../lib/useKeptChoice'

export type CardsOrTable = 'cards' | 'table'

/** Kept in this browser, for each list on its own. Phones start with cards: they are too narrow for fields in a table. */
export function useCardsOrTable(list: string, usual: CardsOrTable = 'cards') {
  const phone = useMediaQuery((theme: Theme) => theme.breakpoints.down('sm'), { noSsr: true })
  return useKeptChoice<CardsOrTable>(
    `ss360.view.${list}`,
    usual === 'cards' || phone ? ['cards', 'table'] : ['table', 'cards'],
  )
}

export interface ViewSwitchProps {
  /** What it's for, e.g. "Show arrays as". */
  label: string
  value: CardsOrTable
  onChange: (view: CardsOrTable) => void
}

/** Shows a list as cards, or as a table with one line for each. */
export function ViewSwitch({ label, value, onChange }: ViewSwitchProps) {
  return (
    <ToggleButtonGroup
      exclusive
      size="small"
      color="secondary"
      aria-label={label}
      value={value}
      onChange={(_, next: CardsOrTable | null) => next && onChange(next)}
      sx={{ '& .MuiToggleButton-root': { gap: 0.75, px: 1.25 } }}
    >
      <ToggleButton value="cards">
        <ViewAgendaIcon fontSize="small" />
        Cards
      </ToggleButton>
      <ToggleButton value="table">
        <TableRowsIcon fontSize="small" />
        Table
      </ToggleButton>
    </ToggleButtonGroup>
  )
}
