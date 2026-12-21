import PrintOutlined from '@mui/icons-material/PrintOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import type { SalesReportRow } from '../../api/types'
import { DataTable, PageHeader, StatCard, type Column } from '../../components/data'
import { formatCurrency, formatDate, formatNumber } from '../../lib/format'

type Money = keyof Pick<
  SalesReportRow,
  'grossSale' | 'markup' | 'cos' | 'discount' | 'backCharge' | 'netCommission' | 'paid' | 'pending'
>
const money = (id: Money, label: string): Column<SalesReportRow> => ({
  id,
  label,
  render: (r) => formatCurrency(r[id]),
  sortValue: (r) => r[id],
  align: 'right',
})

const columns: Column<SalesReportRow>[] = [
  {
    id: 'project',
    label: 'Project Details',
    render: (r) => r.projectDetails,
    sortValue: (r) => r.projectDetails,
  },
  { id: 'company', label: 'Site Company Name', render: (r) => r.siteCompanyName ?? '--' },
  {
    id: 'ec',
    label: 'Energy Consultant',
    render: (r) => r.energyConsultant,
    sortValue: (r) => r.energyConsultant,
  },
  {
    id: 'approved',
    label: 'Approved On',
    render: (r) => formatDate(r.approvedOn),
    sortValue: (r) => r.approvedOn,
  },
  { id: 'kw', label: 'kW', render: (r) => formatNumber(r.kw), sortValue: (r) => r.kw, align: 'right' },
  money('grossSale', 'Gross Sale'),
  { id: 'plan', label: 'Plan Type', render: (r) => r.planType },
  money('markup', 'Markup'),
  money('cos', 'COS'),
  money('discount', 'Discount'),
  money('backCharge', 'Back Charge'),
  money('netCommission', 'Net Commission'),
  money('paid', 'Paid'),
  money('pending', 'Pending'),
]

type Period = 'monthly' | 'annually'

/** "Generate Sales Report": pick a month or a year, see totals and the detail table, print it. */
export function ReportsView({
  rows,
  initialMonth = '2026-12',
}: {
  rows: SalesReportRow[]
  initialMonth?: string
}) {
  const [period, setPeriod] = useState<Period>('monthly')
  const [month, setMonth] = useState(initialMonth)
  const [year, setYear] = useState(initialMonth.slice(0, 4))
  const years = [...new Set(rows.map((r) => r.approvedOn.slice(0, 4)))].sort().reverse()
  const inPeriod = rows.filter((r) =>
    period === 'monthly' ? r.approvedOn.slice(0, 7) === month : r.approvedOn.slice(0, 4) === year,
  )
  const sum = (key: Money | 'kw') => inPeriod.reduce((total, r) => total + r[key], 0)

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <PageHeader
        title="Reports"
        actions={
          <Button
            variant="outlined"
            color="inherit"
            startIcon={<PrintOutlined />}
            onClick={() => window.print()}
          >
            Print
          </Button>
        }
      />
      <Card sx={{ p: 2.5, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
        <Typography variant="h3" component="h2" sx={{ mr: 'auto' }}>
          Generate Sales Report
        </Typography>
        <ToggleButtonGroup
          exclusive
          size="small"
          color="secondary"
          value={period}
          onChange={(_, v: Period | null) => v && setPeriod(v)}
          aria-label="Report period"
        >
          <ToggleButton value="monthly">Monthly</ToggleButton>
          <ToggleButton value="annually">Annually</ToggleButton>
        </ToggleButtonGroup>
        {period === 'monthly' ? (
          <TextField
            type="month"
            size="small"
            label="Month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        ) : (
          <TextField select size="small" label="Year" value={year} onChange={(e) => setYear(e.target.value)}>
            {(years.length ? years : [year]).map((y) => (
              <MenuItem key={y} value={y}>
                {y}
              </MenuItem>
            ))}
          </TextField>
        )}
      </Card>
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, minmax(0, 1fr))',
            md: 'repeat(4, minmax(0, 1fr))',
          },
        }}
      >
        <StatCard value={inPeriod.length} label="Projects" />
        <StatCard value={formatNumber(sum('kw'))} label="kW sold" />
        <StatCard value={formatCurrency(sum('grossSale'))} label="Gross sales" />
        <StatCard value={formatCurrency(sum('netCommission'))} label="Net commission" />
      </Box>
      <DataTable
        key={`${period}-${month}-${year}`}
        label="Sales report details"
        columns={columns}
        rows={inPeriod}
        getRowId={(r) => r.projectDetails}
        initialSort={{ columnId: 'approved', direction: 'desc' }}
        emptyText="No approved projects in this period"
      />
    </Box>
  )
}
