import TableRowsIcon from '@mui/icons-material/TableRowsOutlined'
import ViewAgendaIcon from '@mui/icons-material/ViewAgendaOutlined'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import { useKeptChoice } from '../../lib/useKeptChoice'

export type CardsOrTable = 'cards' | 'table'

/** Kept in this browser, for each list on its own. */
export const useCardsOrTable = (list: string) =>
  useKeptChoice<CardsOrTable>(`ss360.view.${list}`, ['cards', 'table'])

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
