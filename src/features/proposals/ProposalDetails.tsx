import CheckIcon from '@mui/icons-material/Check'
import RemoveIcon from '@mui/icons-material/Remove'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import { useId, useState, type ReactNode } from 'react'
import type { ProposalItem, ProposalPart, ProposalWarranty, SavedProposal, Site } from '../../api/types'
import { InfoTip, PageTabs, PlainTable, SectionTitle, type PlainColumn } from '../../components/data'
import { visuallyHiddenSx } from '../../components/form/fieldLayout'
import { formatCurrency, formatNumber } from '../../lib/format'
import { accountCardPadding } from '../accounts/accountCard'
import { belowHeader } from '../accounts/stickyHeader'
import { FactGrid } from '../orders/FactGrid'
import { proposalParts } from '../settings/proposalParts'
import { maxBackfeed } from './backfeed'
import {
  hasSystem,
  itemLists,
  listTitles,
  type ItemList,
  priceTitle,
  systemTitle,
  listDetail,
} from './newProposal'
import type { EditPart } from './ProposalPartDialog'
import { PowerOutputLine } from './PowerOutput'
import { ProposalSection } from './ProposalSection'
import { formatLoss } from './systemLoss'
import { proposalAnchor, type ProposalSectionId } from './proposalMenu'

const hidden = '*****'
const sum = <T,>(rows: T[], amount: (row: T) => number) => rows.reduce((total, r) => total + amount(r), 0)

/** The live portal's column for what an item is. */
const emptyText: Record<ItemList, string> = {
  batteries: 'No batteries.',
  adders: 'No adders.',
  mainService: 'No main service work.',
}

export interface ProposalDetailsProps {
  saved: SavedProposal
  site: Site
  hideCosts: boolean
  /** The site's notes. Left out inside an order, whose account has them. */
  notes?: ReactNode
  /** The proposal's files. Left out inside an order, which lists them itself. */
  files?: ReactNode
  /** Shows the commission with the price, once asked. Left out where Your Build opens it. */
  commission?: { shown: boolean; onShow: (shown: boolean) => void }
}

/** Opens a window for one part. `addedOnly` lists only the items already on the proposal. */
export interface ProposalEditing {
  onEdit: (part: EditPart, addedOnly?: boolean) => void
}

/** What was filled in on the proposal form, in the live portal's cards and order, to read. */
export function ProposalDetails({ saved, site, hideCosts, notes, files, commission }: ProposalDetailsProps) {
  const { content, breakdown, equipment } = saved
  const { arrays } = breakdown
  const money = (n: number | null) => (hideCosts ? hidden : formatCurrency(n))
  const nameOf = (part: string) => equipment.find((e) => e.part === part)?.name ?? '--'

  return (
    <>
      {hasSystem(content.kind) && (
        <ProposalSection part="system" title={systemTitle}>
          {arrays.length > 0 && (
            <FactGrid
              label={systemTitle}
              facts={[
                ['Panel Mfr.', content.panelMaker],
                ['Panel Model', nameOf('Panel')],
                ['Inverter Mfr.', content.inverterMaker],
                ['Inverter Model', nameOf('Inverter')],
              ]}
            />
          )}
          <PlainTable
            label="Arrays"
            rows={arrays.map((a, i) => ({ ...a, number: i + 1 }))}
            getRowId={(a) => String(a.number)}
            emptyText="No arrays."
            columns={[
              { label: 'Array', render: (a) => a.number },
              { label: 'Assembly Description', render: (a) => a.assembly, total: 'Subtotal' },
              { label: 'Install Type', render: (a) => a.installType },
              { label: 'Azimuth', align: 'right', render: (a) => `${a.azimuth}°` },
              { label: 'Pitch', align: 'right', render: (a) => `${a.pitch}°` },
              { label: 'Qty', align: 'right', render: (a) => a.qty, total: sum(arrays, (a) => a.qty) },
              {
                label: 'kW (DC)',
                align: 'right',
                render: (a) => a.kw.toFixed(2),
                total: sum(arrays, (a) => a.kw).toFixed(2),
              },
              {
                label: 'kWh',
                align: 'right',
                render: (a) => formatNumber(a.kwh),
                total: formatNumber(sum(arrays, (a) => a.kwh)),
              },
              { label: 'Orientation', render: (a) => a.orientation ?? 'Portrait' },
              {
                label: 'System Loss',
                align: 'right',
                render: (a) => formatLoss(a.losses),
              },
              {
                label: 'Net Cost',
                align: 'right',
                render: (a) => money(a.cost),
                total: money(sum(arrays, (a) => a.cost)),
              },
            ]}
          />
        </ProposalSection>
      )}

      {itemLists.map((list) => (
        <ProposalSection key={list} part={list} title={listTitles[list]}>
          {list === 'mainService' && (
            <PowerOutputLine
              output={breakdown.powerOutput}
              max={maxBackfeed(content.mainServicePanel ?? site.mainService, breakdown.mainService)}
            />
          )}
          <PlainTable
            label={listTitles[list]}
            rows={breakdown[list]}
            getRowId={(item) => item.id}
            emptyText={emptyText[list]}
            columns={itemColumns(breakdown[list], listDetail[list], money)}
          />
        </ProposalSection>
      ))}

      <WarrantyCard saved={saved} money={money} />
      <PriceCard saved={saved} money={money} commission={commission} />
      <ProposalSection part="display" title="Proposal Information">
        <ShownList parts={content.show} />
      </ProposalSection>
      {notes}
      {files}
    </>
  )
}

type Money = (n: number | null) => string

function itemColumns(items: ProposalItem[], detail: string, money: Money): PlainColumn<ProposalItem>[] {
  return [
    { label: '#', render: (item) => items.indexOf(item) + 1 },
    {
      label: 'Description',
      render: (item) => (
        <>
          {item.name} {item.info && <InfoTip label={`About ${item.name}`}>{item.info}</InfoTip>}
        </>
      ),
      total: 'Total',
    },
    { label: detail, render: (item) => item.detail },
    { label: 'Qty', align: 'right', render: (item) => item.qty, total: sum(items, (i) => i.qty) },
    { label: 'Unit Cost', align: 'right', render: (item) => money(item.price) },
    {
      label: 'Net Cost',
      align: 'right',
      render: (item) => money(item.price * item.qty),
      total: money(sum(items, (i) => i.price * i.qty)),
    },
  ]
}

/** A card whose tabs switch what it shows. */
function TabbedCard<V extends string>({
  part,
  label,
  tabs,
}: {
  part: ProposalSectionId
  label: string
  tabs: { value: V; label: string; content: ReactNode }[]
}) {
  const titleId = useId()
  const [picked, setPicked] = useState(tabs[0].value)
  // Editing can take away the tab that was open.
  const tab = tabs.find((t) => t.value === picked) ?? tabs[0]
  return (
    <Box
      component="section"
      id={proposalAnchor(part)}
      tabIndex={-1}
      aria-labelledby={titleId}
      sx={{
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
        scrollMarginTop: belowHeader,
        '&:focus': { outline: 'none' },
      }}
    >
      <Box sx={{ px: accountCardPadding }}>
        <SectionTitle id={titleId} title={label} />
      </Box>
      <Card sx={{ minWidth: 0, borderColor: 'st.cardOutline' }}>
        <Box sx={{ px: { xs: 1, sm: 2 }, pt: 1 }}>
          <PageTabs
            compact
            label={label}
            tabs={tabs.map(({ value, label: name }) => ({ value, label: name }))}
            value={tab.value}
            onChange={setPicked}
          />
        </Box>
        <Box role="tabpanel" aria-label={tab.label} sx={{ p: 1.5 }}>
          {tab.content}
        </Box>
      </Card>
    </Box>
  )
}

interface CardProps {
  saved: SavedProposal
  money: Money
}

function PriceCard({
  saved: { content, breakdown },
  money,
  commission,
}: CardProps & Pick<ProposalDetailsProps, 'commission'>) {
  const secret = (n: number | null) => (commission?.shown ? money(n) : hidden)
  const amounts = (label: string, rows: [name: string, amount: number][], empty = 'None.') => (
    <PlainTable
      label={label}
      rows={rows}
      getRowId={([name], i) => `${name}-${i}`}
      emptyText={empty}
      columns={[
        { label: 'Description', render: ([name]) => name },
        { label: 'Amount', align: 'right', render: ([, amount]) => money(amount) },
      ]}
    />
  )
  const given = (rows: [string, number | null][]) => rows.filter((r): r is [string, number] => Boolean(r[1]))

  return (
    <TabbedCard
      part="price"
      label={priceTitle}
      tabs={[
        ...(commission
          ? [
              {
                value: 'commission' as const,
                label: 'Commission',
                content: (
                  <Box sx={{ display: 'grid', gap: 1.5, justifyItems: 'start' }}>
                    <Box sx={{ width: '100%', minWidth: 0 }}>
                      <PlainTable
                        label="Commission"
                        rows={
                          [
                            [
                              'Base Cost',
                              money(breakdown.baseCost),
                              'Per Watt',
                              secret(content.commissionPerWatt),
                            ],
                            [
                              'Extra Cost',
                              money(sum(breakdown.fees, (f) => f.amount)),
                              'Lump Sum',
                              secret(content.commissionLumpSum),
                            ],
                            ['Base PPW', money(breakdown.basePpw)],
                            // Has the commission in it.
                            ['System PPW', secret(breakdown.systemPpw)],
                          ] as string[][]
                        }
                        getRowId={([name]) => name}
                        emptyText="None."
                        columns={[
                          { label: 'Description', render: (r) => r[0] },
                          { label: 'Amount', align: 'right', render: (r) => r[1] },
                          { label: 'Commission', render: (r) => r[2] },
                          { label: 'Amount', align: 'right', render: (r) => r[3] },
                        ]}
                      />
                    </Box>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => commission.onShow(!commission.shown)}
                    >
                      {commission.shown ? 'Hide Commission' : 'Show Commission'}
                    </Button>
                  </Box>
                ),
              },
            ]
          : []),
        {
          value: 'allowances',
          label: 'Allowances',
          content: amounts(
            'Allowances',
            content.allowances.map((a) => [a.type, a.amount]),
            'No allowances.',
          ),
        },
        {
          value: 'downPayment',
          label: 'Down Pmt',
          content: amounts(
            'Down payment',
            given([['Down payment', content.downPayment]]),
            'No down payment.',
          ),
        },
        {
          value: 'discounts',
          label: 'Disc',
          content: amounts(
            'Discounts',
            given([
              ['Energy Consultant Discount', content.consultantDiscount],
              ['Dealer Discount', content.dealerDiscount],
            ]),
            'No discounts.',
          ),
        },
        {
          value: 'rebate',
          label: 'Rebate',
          content: amounts(
            'Rebate',
            content.rebateCode ? [[content.rebateCode, breakdown.rebate]] : [],
            'No rebate.',
          ),
        },
        {
          value: 'extra',
          label: 'Extra',
          content: amounts(
            'Extra',
            breakdown.fees.map((f) => [f.name, f.amount]),
          ),
        },
      ]}
    />
  )
}

/** What the customer sees, to read. */
function ShownList({ parts }: { parts: ProposalPart[] }) {
  return (
    <Box
      component="ul"
      aria-label="Proposal Information"
      sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexWrap: 'wrap', gap: '8px 20px' }}
    >
      {proposalParts.map((part) => {
        const on = parts.includes(part.id)
        const Icon = on ? CheckIcon : RemoveIcon
        return (
          <Box
            key={part.id}
            component="li"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.5,
              color: on ? 'text.primary' : 'text.secondary',
            }}
          >
            <Icon fontSize="small" color={on ? 'secondary' : 'inherit'} />
            {part.label}
            <Box component="span" sx={visuallyHiddenSx}>
              {on ? ': shown' : ': not shown'}
            </Box>
          </Box>
        )
      })}
    </Box>
  )
}

function WarrantyCard({ saved: { breakdown }, money }: CardProps) {
  const covers = (w: ProposalWarranty) => {
    const battery = breakdown.batteries.find((b) => b.id === w.itemId)
    return battery ? `${w.covers}: ${battery.name}` : w.covers
  }
  const table = (label: string, rows: ProposalWarranty[]) => (
    <PlainTable
      label={label}
      rows={rows}
      getRowId={(w) => w.itemId ?? w.covers}
      emptyText="Equipment warranties show here once there is equipment."
      columns={[
        { label: 'Description', render: covers, total: 'Total' },
        { label: 'Type', render: (w) => w.type },
        { label: 'Years', align: 'right', render: (w) => w.years },
        {
          label: 'Net Cost',
          align: 'right',
          render: (w) => money(w.cost),
          total: money(sum(rows, (w) => w.cost)),
        },
      ]}
    />
  )
  return (
    <TabbedCard
      part="warranty"
      label="Warranty"
      tabs={[
        {
          value: 'equipment',
          label: 'Equipment Warranty',
          content: table('Equipment Warranty', breakdown.equipmentWarranty),
        },
        {
          value: 'installer',
          label: 'Installer Warranty',
          content: table('Installer Warranty', breakdown.installerWarranty),
        },
      ]}
    />
  )
}
