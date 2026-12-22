import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import FormHelperText from '@mui/material/FormHelperText'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableFooter from '@mui/material/TableFooter'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import MuiTextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useId } from 'react'
import { FieldError } from '../../components/form'
import { formatCurrency, formatNumber } from '../../lib/format'
import {
  columnTotal,
  emptyYear,
  isBad,
  monthKwh,
  months,
  usageColumns,
  type MonthEntry,
  type UsageColumn,
} from './monthlyUsage'

const numeric = { textAlign: 'right', fontVariantNumeric: 'tabular-nums' } as const
/** The month names stay in view while the table scrolls sideways on small screens. */
const pinned = { position: 'sticky', left: 0, zIndex: 1, bgcolor: 'background.paper' } as const

export interface MonthlyUsageTableProps {
  value: MonthEntry[]
  onChange: (value: MonthEntry[]) => void
  /** Marks the boxes that aren't numbers. */
  showErrors: boolean
  /** Import, Export and Download Template, which are still to be rebuilt. */
  onFileAction: (name: string) => void
}

/** A year of utility bills, month by month. On the live portal this is the Utility Usage window. */
export function MonthlyUsageTable({ value, onChange, showErrors, onFileAction }: MonthlyUsageTableProps) {
  const id = useId()
  const set = (month: number, column: UsageColumn, text: string) =>
    onChange(value.map((m, i) => (i === month ? { ...m, [column]: text } : m)))

  const totalKwh = value.reduce((sum, m) => sum + monthKwh(m), 0)
  const totalBill = columnTotal(value, 'bill')
  const anyBad = showErrors && value.some((m) => usageColumns.some((c) => isBad(m[c.id])))

  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="body2" color="textSecondary" id={`${id}-hint`}>
        Enter the bill amount and either On Peak and Off Peak or Standard kWh usage.
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, my: 1.5 }}>
        {['Download Template', 'Import', 'Export'].map((name) => (
          <Button key={name} size="small" variant="outlined" onClick={() => onFileAction(name)}>
            {name}
          </Button>
        ))}
        <Button size="small" variant="outlined" onClick={() => onChange(emptyYear())}>
          Clear
        </Button>
      </Box>
      <Box sx={{ overflowX: 'auto' }}>
        <Table
          size="small"
          aria-label="Monthly usage"
          aria-describedby={`${id}-hint`}
          sx={{ minWidth: 760, '& td, & th': { px: 0.75 } }}
        >
          <TableHead>
            <TableRow>
              <TableCell sx={pinned}>Month</TableCell>
              {usageColumns.map((c) => (
                <TableCell key={c.id} sx={numeric}>
                  {c.label}
                </TableCell>
              ))}
              <TableCell sx={{ ...numeric, whiteSpace: 'nowrap' }}>Total kWh</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {value.map((entry, i) => (
              <TableRow key={months[i]}>
                <TableCell component="th" scope="row" sx={pinned}>
                  {months[i]}
                </TableCell>
                {usageColumns.map((c) => (
                  <TableCell key={c.id}>
                    <MuiTextField
                      size="small"
                      fullWidth
                      value={entry[c.id]}
                      onChange={(event) => set(i, c.id, event.target.value)}
                      error={showErrors && isBad(entry[c.id])}
                      slotProps={{
                        htmlInput: {
                          'aria-label': `${months[i]} ${c.label}`,
                          'aria-describedby': showErrors && isBad(entry[c.id]) ? `${id}-error` : undefined,
                          inputMode: 'decimal',
                          maxLength: 12,
                          style: numeric,
                        },
                      }}
                    />
                  </TableCell>
                ))}
                <TableCell sx={numeric}>{formatNumber(monthKwh(entry))}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter
            sx={{ '& td, & th': { typography: 'subtitle2', color: 'text.primary', borderBottom: 0 } }}
          >
            <TableRow>
              <TableCell component="th" scope="row" sx={pinned}>
                Total
              </TableCell>
              {usageColumns.map((c) => (
                <TableCell key={c.id} sx={{ ...numeric, pr: 2 }}>
                  {/* Demand is a peak, not an amount, so it doesn't add up over a year. */}
                  {c.id === 'demandKw'
                    ? '--'
                    : c.id === 'bill'
                      ? formatCurrency(totalBill)
                      : formatNumber(columnTotal(value, c.id))}
                </TableCell>
              ))}
              <TableCell sx={numeric}>{formatNumber(totalKwh)}</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </Box>
      {anyBad && (
        <FormHelperText id={`${id}-error`} error sx={{ mx: 0 }}>
          <FieldError>Enter numbers only in the marked boxes, like 1200</FieldError>
        </FormHelperText>
      )}
      <Typography variant="body2" sx={{ mt: 1.5 }}>
        Cost / kWh for Energy: <b>{totalKwh > 0 ? formatCurrency(totalBill / totalKwh) : '--'}</b>
      </Typography>
    </Box>
  )
}
