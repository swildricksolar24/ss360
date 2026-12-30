import CheckIcon from '@mui/icons-material/Check'
import RemoveIcon from '@mui/icons-material/Remove'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import Typography from '@mui/material/Typography'
import { useId, useState, type ReactNode } from 'react'
import type { ProposalItem, ProposalPart, ProposalWarranty, SavedProposal, Site } from '../../api/types'
import {
  InfoTip,
  PageTabs,
  PlainTable,
  SectionTitle,
  TableButton,
  type PlainColumn,
} from '../../components/data'
import { CheckboxGroup } from '../../components/form'
import { visuallyHiddenSx } from '../../components/form/fieldLayout'
import { formatCurrency, formatNumber } from '../../lib/format'
import { layout } from '../../theme'
import { accountCardPadding } from '../accounts/accountCard'
import { belowHeader } from '../accounts/stickyHeader'
import { FactGrid } from '../orders/FactGrid'
import { proposalParts } from '../settings/proposalParts'
import { maxBackfeed } from './backfeed'
import { EditButton } from './EditButton'
import { itemLists, listTitles, type ItemList } from './newProposal'
import type { EditPart } from './ProposalPartDialog'
import { PowerOutput } from './PowerOutput'
import { ProposalSection } from './ProposalSection'
import { formatLoss } from './systemLoss'
import { proposalAnchor, type ProposalSectionId } from './proposalMenu'

const hidden = '*****'
const sum = <T,>(rows: T[], amount: (row: T) => number) => rows.reduce((total, r) => total + amount(r), 0)

/** The live portal's column for what an item is. */
const detailLabel: Record<ItemList, string> = { batteries: 'Mfr.', adders: 'UOM', mainService: 'Type' }
const emptyText: Record<ItemList, string> = {
  batteries: 'No batteries.',
  adders: 'No adders.',
  mainService: 'No main service work.',
}

export interface ProposalDetailsProps {
  saved: SavedProposal
  site: Site
  hideCosts: boolean
  commissionShown: boolean
  onShowCommission: (shown: boolean) => void
  /** Left out when the proposal can't change. The cards are then only to read. */
  editing?: ProposalEditing
}

/** The options on the cards. */
export interface ProposalEditing {
  /** Opens a window for one part. `addedOnly` lists only the items already on the proposal. */
  onEdit: (part: EditPart, addedOnly?: boolean) => void
  onAddNote: () => void
  /** Opens the losses of one array, by its place in the list. */
  onLoss: (array: number) => void
  /** Opens the main panel's ratings. */
  onBackfeed: () => void
  /** Saves what the customer sees, right away. */
  onShowParts: (parts: ProposalPart[]) => Promise<unknown>
}

/** What was filled in on the proposal form, in the live portal's cards, order and options. */
export function ProposalDetails({ saved, site, hideCosts, editing, ...commission }: ProposalDetailsProps) {
  const { content, breakdown, equipment } = saved
  const { arrays } = breakdown
  const money = (n: number | null) => (hideCosts ? hidden : formatCurrency(n))
  const nameOf = (part: string) => equipment.find((e) => e.part === part)?.name ?? '--'

  return (
    <>
      <ProposalSection
        part="system"
        title="System"
        action={
          editing &&
          arrays.length > 0 && <EditButton label="Edit System" onClick={() => editing.onEdit('system')} />
        }
      >
        {arrays.length > 0 && (
          <FactGrid
            label="System"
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
            { label: 'Description', render: (a) => a.assembly, total: 'Subtotal' },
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
            {
              label: 'System Loss',
              align: 'right',
              render: (a) =>
                editing ? (
                  <TableButton onClick={() => editing.onLoss(a.number - 1)}>
                    <Box component="span" sx={visuallyHiddenSx}>
                      System Loss for Array {a.number}:{' '}
                    </Box>
                    {formatLoss(a.losses)}
                  </TableButton>
                ) : (
                  formatLoss(a.losses)
                ),
            },
            {
              label: 'Net Cost',
              align: 'right',
              render: (a) => money(a.cost),
              total: money(sum(arrays, (a) => a.cost)),
            },
          ]}
        />
        {editing && <CardButton label="Add Array" onClick={() => editing.onEdit('addArray')} />}
      </ProposalSection>

      {itemLists.map((list) => (
        <ProposalSection
          key={list}
          part={list}
          title={listTitles[list]}
          action={
            editing &&
            breakdown[list].length > 0 && (
              <EditButton label={`Edit ${listTitles[list]}`} onClick={() => editing.onEdit(list, true)} />
            )
          }
        >
          {list === 'mainService' && (
            <PowerOutput
              output={breakdown.powerOutput}
              max={maxBackfeed(content.mainServicePanel ?? site.mainService, breakdown.mainService)}
              onCheck={editing?.onBackfeed}
            />
          )}
          <PlainTable
            label={listTitles[list]}
            rows={breakdown[list]}
            getRowId={(item) => item.id}
            emptyText={emptyText[list]}
            columns={itemColumns(breakdown[list], detailLabel[list], money)}
          />
          {editing && (
            <CardButton
              label="Add / Modify"
              fullLabel={`Add / Modify: ${listTitles[list]}`}
              onClick={() => editing.onEdit(list)}
            />
          )}
        </ProposalSection>
      ))}

      <Box
        sx={{
          display: 'grid',
          gap: { xs: 2, lg: 3 },
          // About live's shares: the price has more tabs.
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            [`@${layout.proposalThreeColumns}`]: 'minmax(0, 3fr) minmax(0, 2fr)',
          },
        }}
      >
        <PriceCard saved={saved} money={money} editing={editing} {...commission} />
        <WarrantyCard saved={saved} money={money} editing={editing} />
      </Box>

      <ProposalSection
        part="display"
        title="Display in Proposal"
        description={editing && 'Changes save right away.'}
      >
        {editing ? (
          <ShownParts parts={content.show} onChange={editing.onShowParts} />
        ) : (
          <ShownList parts={content.show} />
        )}
      </ProposalSection>

      <ProposalSection part="notes" title="Notes" description="Internal. The customer doesn't see them.">
        <Typography
          color={content.note ? undefined : 'textSecondary'}
          sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}
        >
          {content.note || 'No notes.'}
        </Typography>
        {editing && <CardButton label="Add Notes" onClick={editing.onAddNote} />}
      </ProposalSection>
    </>
  )
}

/** Opens a window to add to a card or change it. */
function CardButton(props: { label: string; fullLabel?: string; onClick: () => void }) {
  return (
    <Button
      size="small"
      variant="outlined"
      aria-label={props.fullLabel}
      onClick={props.onClick}
      sx={{ alignSelf: 'flex-start', justifySelf: 'start' }}
    >
      {props.label}
    </Button>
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
        <Box role="tabpanel" aria-label={tab.label} sx={{ p: { xs: 2, sm: 3 } }}>
          {tab.content}
        </Box>
      </Card>
    </Box>
  )
}

interface CardProps {
  saved: SavedProposal
  money: Money
  editing?: ProposalEditing
}

function PriceCard({
  saved: { content, breakdown },
  money,
  commissionShown,
  onShowCommission,
  editing,
}: CardProps & Pick<ProposalDetailsProps, 'commissionShown' | 'onShowCommission'>) {
  const secret = (n: number | null) => (commissionShown ? money(n) : hidden)
  const options = (...buttons: [label: string, part: EditPart][]) =>
    editing &&
    buttons.map(([label, part]) => (
      <CardButton key={label} label={label} onClick={() => editing.onEdit(part)} />
    ))
  const amounts = (
    label: string,
    rows: [name: string, amount: number][],
    empty = 'None.',
    ...buttons: [label: string, part: EditPart][]
  ) => (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2 }}>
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
      {editing && buttons.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>{options(...buttons)}</Box>
      )}
    </Box>
  )
  const given = (rows: [string, number | null][]) => rows.filter((r): r is [string, number] => Boolean(r[1]))

  return (
    <TabbedCard
      part="price"
      label="Price"
      tabs={[
        {
          value: 'commission',
          label: 'Commission',
          content: (
            <Box sx={{ display: 'grid', gap: 2, justifyItems: 'start' }}>
              <Box sx={{ width: '100%', minWidth: 0 }}>
                <PlainTable
                  label="Commission"
                  rows={
                    [
                      ['Base Cost', money(breakdown.baseCost), 'Per Watt', secret(content.commissionPerWatt)],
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
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {options(['Edit Commission', 'commission'])}
                <CardButton
                  label={commissionShown ? 'Hide Commission' : 'Show Commission'}
                  onClick={() => onShowCommission(!commissionShown)}
                />
              </Box>
            </Box>
          ),
        },
        {
          value: 'allowances',
          label: 'Allowances',
          content: amounts(
            'Allowances',
            content.allowances.map((a) => [a.type, a.amount]),
            'No allowances.',
            ['Add Allowance', 'addAllowance'],
            ...(content.allowances.length
              ? ([['Edit Allowances', 'allowances']] as [string, EditPart][])
              : []),
          ),
        },
        {
          value: 'downPayment',
          label: 'Down Pmt',
          content: amounts(
            'Down payment',
            given([['Down payment', content.downPayment]]),
            'No down payment.',
            [content.downPayment ? 'Edit Down Payment' : 'Add Down Payment', 'payment'],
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
            [
              content.consultantDiscount || content.dealerDiscount ? 'Edit Discounts' : 'Add Discount',
              'payment',
            ],
          ),
        },
        {
          value: 'rebate',
          label: 'Rebate',
          content: amounts(
            'Rebate',
            content.rebateCode ? [[content.rebateCode, breakdown.rebate]] : [],
            'No rebate.',
            [content.rebateCode ? 'Edit Rebate' : 'Add Rebate', 'payment'],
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
      aria-label="Display in Proposal"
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

/** What the customer sees. Each tick saves right away, as the plans' prices don't change. */
function ShownParts(props: { parts: ProposalPart[]; onChange: ProposalEditing['onShowParts'] }) {
  const [parts, setParts] = useState<string[]>(props.parts)
  return (
    <CheckboxGroup
      label="What the customer sees"
      options={proposalParts.map((part) => ({ value: part.id, label: part.label }))}
      value={parts}
      onChange={(next) => {
        setParts(next)
        // Back to what is saved, if it couldn't be.
        props.onChange(next as ProposalPart[]).catch(() => setParts(props.parts))
      }}
    />
  )
}

function WarrantyCard({ saved: { breakdown }, money, editing }: CardProps) {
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
          total: rows.some((w) => w.cost === null) ? '--' : money(sum(rows, (w) => w.cost ?? 0)),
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
          content: (
            <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2 }}>
              {table('Equipment Warranty', breakdown.equipmentWarranty)}
              {/* Only batteries have a second kind to pick. */}
              {editing && breakdown.batteries.length > 0 && (
                <CardButton
                  label="Edit Equipment Warranty"
                  onClick={() => editing.onEdit('equipmentWarranty')}
                />
              )}
            </Box>
          ),
        },
        {
          value: 'installer',
          label: 'Installer Warranty',
          content: (
            <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2 }}>
              {table('Installer Warranty', breakdown.installerWarranty)}
              {editing && (
                <CardButton label="Edit Installer Warranty" onClick={() => editing.onEdit('warranty')} />
              )}
            </Box>
          ),
        },
      ]}
    />
  )
}
