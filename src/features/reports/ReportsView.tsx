import PrintOutlined from '@mui/icons-material/PrintOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import GlobalStyles from '@mui/material/GlobalStyles'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { useMemo, useState } from 'react'
import type { SalesReport, SalesReportRow } from '../../api/types'
import {
  DataTable,
  PageHeader,
  StatCard,
  TableButton,
  TableLink,
  useSelectFilters,
  type Column,
  type FilterField,
} from '../../components/data'
import { formatDate, formatDollars, formatKw } from '../../lib/format'
import { proposalPath } from '../../lib/paths'
import { motion, radius } from '../../theme'
import { monthName, monthSummaries, sum, type MonthSummary } from './salesReport'

/** Shown and added up the way the live portal does: whole dollars, and "$0" for none. */
const money = <K extends string, T extends Record<K, number>>(
  id: K,
  label: string,
  width: number,
): Column<T> => ({
  id,
  label,
  width,
  render: (r) => formatDollars(r[id]),
  sortValue: (r) => r[id],
  exportValue: (r) => r[id],
  excel: { value: (r) => r[id], format: 'dollars' },
  total: (rows) => formatDollars(sum(rows, id)),
  align: 'right',
})

const kw = <T extends { kw: number }>(width: number): Column<T> => ({
  id: 'kw',
  label: 'kW',
  width,
  render: (r) => formatKw(r.kw),
  excel: { value: (r) => r.kw, format: 'kw' },
  sortValue: (r) => r.kw,
  total: (rows) => formatKw(sum(rows, 'kw')),
  align: 'right',
})

/** Live's columns, in live's order. */
const projectColumns: Column<SalesReportRow>[] = [
  {
    id: 'project',
    label: 'Project Details',
    width: 308,
    render: (r) => (
      <>
        <Typography sx={{ fontWeight: 600 }}>{r.name}</Typography>
        <Typography variant="body2" color="textSecondary">
          {r.address}
        </Typography>
        <Typography variant="body2" component="div">
          <TableLink to={proposalPath(r)}>{r.proposalNumber}</TableLink>
        </Typography>
      </>
    ),
    sortValue: (r) => r.name,
    exportValue: (r) => `${r.name}, ${r.address}, ${r.proposalNumber}`,
    defaultFrozen: true,
  },
  {
    id: 'company',
    label: 'Site Company Name',
    width: 170,
    render: (r) => r.siteCompanyName ?? '--',
    sortValue: (r) => r.siteCompanyName,
  },
  {
    id: 'ec',
    label: 'Energy Consultant',
    width: 167,
    render: (r) => r.energyConsultant,
    sortValue: (r) => r.energyConsultant,
  },
  {
    id: 'approved',
    label: 'Approved On',
    width: 128,
    render: (r) => formatDate(r.approvedOn),
    excel: { value: (r) => r.approvedOn, format: 'date' },
    sortValue: (r) => r.approvedOn,
  },
  kw(80),
  money('grossSale', 'Gross Sale', 124),
  {
    id: 'plan',
    label: 'Plan Type',
    width: 180,
    render: (r) => r.planType,
    sortValue: (r) => r.planType,
  },
  money('markup', 'Markup', 104),
  money('cos', 'COS', 100),
  money('discount', 'Discount', 112),
  money('backCharge', 'Back Charge', 134),
  money('netCommission', 'Net Commission', 158),
  money('paid', 'Paid', 100),
  money('pending', 'Pending', 108),
]

/**
 * Live's yearly report: one row for each month, in order. The month opens that month's report.
 * Not sortable, as on live.
 */
const monthColumns = (openMonth: (month: string) => void): Column<MonthSummary>[] => [
  {
    id: 'month',
    label: 'Month',
    width: 104,
    render: (r) => <TableButton onClick={() => openMonth(r.month)}>{monthName(r.month)}</TableButton>,
    exportValue: (r) => monthName(r.month),
    defaultFrozen: true,
  },
  ...[
    kw<MonthSummary>(72),
    money<'grossSale', MonthSummary>('grossSale', 'Gross Sale', 94),
    money<'markup', MonthSummary>('markup', 'Markup', 84),
    money<'cos', MonthSummary>('cos', 'COS', 91),
    money<'discount', MonthSummary>('discount', 'Discount', 80),
    money<'backCharge', MonthSummary>('backCharge', 'Back Charge', 76),
    money<'netCommission', MonthSummary>('netCommission', 'Net Commission', 102),
    money<'monthlyBonus', MonthSummary>('monthlyBonus', 'Monthly Bonus', 78),
    money<'paid', MonthSummary>('paid', 'Paid', 82),
    money<'pending', MonthSummary>('pending', 'Pending', 82),
  ].map((c) => ({ ...c, sortValue: undefined })),
]

/** The ones live shows the office. */
const officeIds = ['project', 'ec', 'approved', 'markup', 'backCharge', 'netCommission', 'paid', 'pending']
const officeColumns = projectColumns.filter((c) => officeIds.includes(c.id))
const officeFilters: FilterField<SalesReportRow>[] = [
  { label: 'Dealer', value: (r) => r.dealer },
  { label: 'Energy Consultant', value: (r) => r.energyConsultant },
]

type Period = 'monthly' | 'annually'

export interface ReportsViewProps {
  report: SalesReport
  initialMonth?: string
  /** Every dealer's projects, to narrow down by dealer and consultant. */
  forOffice?: boolean
  /** Like the office's, with the dealer's columns, for a DRM. */
  forDrm?: boolean
}

/** "Generate Sales Report": pick a month or a year, see totals and the detail table, print it. */
export function ReportsView({
  report: { projects: all, bonusTiers },
  initialMonth = '2026-12',
  forOffice = false,
  forDrm = false,
}: ReportsViewProps) {
  const picks = useSelectFilters(all, officeFilters)
  const projects = forOffice ? picks.rows : all
  const [period, setPeriod] = useState<Period>('monthly')
  const [month, setMonth] = useState(initialMonth)
  const [year, setYear] = useState(initialMonth.slice(0, 4))
  const years = [...new Set(projects.map((r) => r.approvedOn.slice(0, 4)))].sort().reverse()
  const inPeriod = projects.filter((r) =>
    period === 'monthly' ? r.approvedOn.slice(0, 7) === month : r.approvedOn.slice(0, 4) === year,
  )
  const periodName = period === 'annually' ? year : month && `${monthName(month)} ${month.slice(0, 4)}`
  const excelName = `Sales report ${periodName}`.trim()
  const kwSold = sum(inPeriod, 'kw')
  const yearColumns = useMemo(
    () =>
      monthColumns((m) => {
        setMonth(m)
        setPeriod('monthly')
      }),
    [],
  )

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      {/* The monthly table is too wide for an upright sheet. */}
      <GlobalStyles styles={{ '@page': { size: 'landscape', margin: '10mm' } }} />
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
      <Card sx={{ p: 1.5, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
        <Typography variant="h3" component="h2" sx={{ mr: 'auto' }}>
          Generate Sales Report
        </Typography>
        {forOffice && picks.filters}
        <ToggleButtonGroup
          exclusive
          size="small"
          color="secondary"
          value={period}
          onChange={(_, v: Period | null) => v && setPeriod(v)}
          aria-label="Report period"
          sx={{
            position: 'relative',
            // One highlight that slides to the chosen button.
            '&::before': {
              content: '""',
              position: 'absolute',
              inset: 0,
              right: '50%',
              borderRadius: `${radius.control}px`,
              bgcolor: 'st.selected',
              transform: period === 'annually' ? 'translateX(100%)' : 'none',
              transition: `transform ${motion.filter}ms ease`,
            },
            '& .MuiToggleButton-root': {
              position: 'relative',
              width: 96,
              '&, &.Mui-selected, &.Mui-selected:hover': { bgcolor: 'transparent' },
            },
            '@media (prefers-reduced-motion: reduce)': { '&::before': { transition: 'none' } },
          }}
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
            sx={{ width: 195 }}
          />
        ) : (
          <TextField
            select
            size="small"
            label="Year"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            sx={{ width: 195 }}
          >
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
          gap: 1.5,
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, minmax(0, 1fr))',
            md: 'repeat(4, minmax(0, 1fr))',
          },
          '@media print': { gridTemplateColumns: 'repeat(4, auto)' },
        }}
      >
        <StatCard value={inPeriod.length} label="Projects" />
        <StatCard value={formatKw(kwSold)} label="kW sold" />
        <StatCard value={formatDollars(sum(inPeriod, 'grossSale'))} label="Gross sales" />
        <StatCard value={formatDollars(sum(inPeriod, 'netCommission'))} label="Net commission" />
      </Box>
      {period === 'monthly' ? (
        <DataTable
          key={month}
          label="Sales report details"
          columns={forOffice && !forDrm ? officeColumns : projectColumns}
          rows={inPeriod}
          tableId={forOffice && !forDrm ? 'office-sales-report' : 'sales-report-monthly'}
          excelName={excelName}
          getRowId={(r) => r.proposalNumber}
          rowLabel={(r) => `${r.proposalNumber}, ${r.name}`}
          searchText={(r) =>
            `${r.proposalNumber} ${r.name} ${r.address} ${r.siteCompanyName ?? ''} ${r.energyConsultant} ${r.planType}`
          }
          rowLines={3}
          fit
          printAllRows
          initialSort={{ columnId: 'approved', direction: 'desc' }}
          emptyText="No approved projects in this period"
        />
      ) : (
        <DataTable
          key={year}
          label="Report summary"
          columns={yearColumns}
          rows={monthSummaries(projects, year, bonusTiers)}
          tableId="sales-report-annual"
          excelName={excelName}
          getRowId={(r) => r.month}
          rowLabel={(r) => monthName(r.month)}
          printAllRows
          paging={false}
          fit
          filters={
            <Typography variant="h3" component="h2" sx={{ mr: 'auto' }}>
              Report Summary
            </Typography>
          }
          emptyText="No approved projects in this period"
        />
      )}
    </Box>
  )
}
