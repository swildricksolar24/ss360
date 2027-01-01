import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import type { SavedProposal, Site } from '../../api/types'
import { PlainTable } from '../../components/data'
import { formatCurrency } from '../../lib/format'
import { layout } from '../../theme'
import { FactGrid } from '../orders/FactGrid'
import { maxBackfeed } from './backfeed'
import { DisplayCards } from './DisplayCards'
import { ItemRows } from './ItemsSection'
import { hasSystem, itemLists, listTitles, priceTitle, systemTitle, type ItemList } from './newProposal'
import { SavedPowerOutput } from './PowerOutput'
import { Fees, PriceRows, type PriceRow } from './PriceSection'
import type { EditPart } from './ProposalPartDialog'
import { ProposalSection } from './ProposalSection'
import { SavedArrays } from './SavedArrays'
import { useCardsOrTable, ViewSwitch } from './ViewSwitch'
import { WarrantyRows } from './WarrantyList'

const hidden = '*****'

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

/**
 * A proposal that can't change anymore. The same cards, in the same order, as while it's being made
 * (NewProposalView), and drawn by the same parts: only the fields and buttons are words here.
 */
export function ProposalDetails({ saved, site, hideCosts, notes, files, commission }: ProposalDetailsProps) {
  const { content } = saved
  return (
    <>
      {hasSystem(content.kind) && <SystemCard saved={saved} hideCosts={hideCosts} />}
      {itemLists.map((list) => (
        <ItemsCard key={list} list={list} saved={saved} site={site} hideCosts={hideCosts} />
      ))}
      <WarrantyCard saved={saved} hideCosts={hideCosts} />
      <PriceCard saved={saved} hideCosts={hideCosts} commission={commission} />
      <ProposalSection part="display" title="Proposal Information">
        <DisplayCards value={content.show} />
      </ProposalSection>
      {notes}
      {files}
    </>
  )
}

interface CardProps {
  saved: SavedProposal
  hideCosts: boolean
}

function SystemCard({ saved: { content, breakdown, equipment }, hideCosts }: CardProps) {
  const nameOf = (part: string) => equipment.find((e) => e.part === part)?.name ?? '--'
  return (
    <ProposalSection part="system" title={systemTitle}>
      {breakdown.arrays.length > 0 ? (
        <>
          <Typography variant="h3">Equipment Details</Typography>
          <FactGrid
            label="Equipment Details"
            facts={[
              ['Panel Mfr.', content.panelMaker],
              ['Panel Model', nameOf('Panel')],
              ['Inverter Mfr.', content.inverterMaker],
              ['Inverter Model', nameOf('Inverter')],
            ]}
            columns={{
              [`@container (min-width: ${layout.proposalTwoColumns}px)`]: {
                gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
              },
            }}
          />
          <SavedArrays arrays={breakdown.arrays} hideCosts={hideCosts} />
        </>
      ) : (
        <Typography color="textSecondary">No arrays.</Typography>
      )}
    </ProposalSection>
  )
}

function ItemsCard({
  list,
  saved: { content, breakdown },
  site,
  hideCosts,
}: CardProps & Pick<ProposalDetailsProps, 'site'> & { list: ItemList }) {
  const [view, setView] = useCardsOrTable(list)
  const items = breakdown[list]
  const panel = content.mainServicePanel ?? site.mainService
  return (
    <ProposalSection part={list} title={listTitles[list]}>
      {(items.length > 0 || list === 'mainService') && (
        <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
          {list === 'mainService' && (
            <SavedPowerOutput
              panel={panel}
              output={breakdown.powerOutput}
              max={maxBackfeed(panel, breakdown.mainService)}
            />
          )}
          {items.length > 0 && (
            <Box sx={{ ml: 'auto' }}>
              <ViewSwitch label={`Show ${listTitles[list]} as`} value={view} onChange={setView} />
            </Box>
          )}
        </Box>
      )}
      {items.length > 0 ? (
        <ItemRows
          list={list}
          rows={items.map((item) => ({ item, qty: item.qty }))}
          view={view}
          hideCosts={hideCosts}
        />
      ) : (
        <Typography color="textSecondary">{emptyText[list]}</Typography>
      )}
    </ProposalSection>
  )
}

function WarrantyCard({ saved: { breakdown }, hideCosts }: CardProps) {
  const rows = (['equipment', 'installer'] as const).flatMap((group) =>
    breakdown[`${group}Warranty`].map((w) => ({
      ...w,
      group,
      id: w.itemId ?? w.covers,
      itemName: breakdown.batteries.find((b) => b.id === w.itemId)?.name,
    })),
  )
  return (
    <ProposalSection part="warranty" title="Warranty">
      <WarrantyRows
        warranties={rows}
        type={(w) => w.type}
        years={(w) => `${w.years} years`}
        hideCosts={hideCosts}
      />
    </ProposalSection>
  )
}

function PriceCard({
  saved: { content, breakdown },
  hideCosts,
  commission,
}: CardProps & Pick<ProposalDetailsProps, 'commission'>) {
  const [view, setView] = useCardsOrTable('price', 'table')
  const money = (n: number | null) => (hideCosts ? hidden : formatCurrency(n))
  const one = (type: string, amount: number | null, detail?: string): PriceRow[] => {
    const name = detail ? `${type}: ${detail}` : type
    return amount ? [{ id: name, type, name, detail, fixed: money(amount) }] : []
  }
  const rows = [
    ...content.allowances
      .flatMap((a) => one('Allowance', a.amount, a.type))
      // Two can be of the same type.
      .map((row, i) => ({ ...row, id: `allowance-${i}` })),
    ...one('Down Payment', content.downPayment),
    ...one('Discount', content.consultantDiscount, 'Energy Consultant'),
    ...one('Discount', content.dealerDiscount, 'Dealer'),
    ...(content.rebateCode ? one('Rebate', breakdown.rebate, content.rebateCode) : []),
  ]
  return (
    <ProposalSection part="price" title={priceTitle}>
      {rows.length > 0 ? (
        <>
          <Box sx={{ alignSelf: 'flex-end' }}>
            <ViewSwitch label={`Show ${priceTitle} as`} value={view} onChange={setView} />
          </Box>
          <PriceRows rows={rows} view={view} />
        </>
      ) : (
        <Typography color="textSecondary">No adjustments.</Typography>
      )}
      <Fees fees={breakdown.fees} hideCosts={hideCosts} />
      {commission && (
        <CommissionFacts content={content} breakdown={breakdown} money={money} {...commission} />
      )}
    </ProposalSection>
  )
}

/** The commission and the costs it's on top of, for where there is no build panel to open them from. */
function CommissionFacts({
  content,
  breakdown,
  money,
  shown,
  onShow,
}: Pick<SavedProposal, 'content' | 'breakdown'> &
  NonNullable<ProposalDetailsProps['commission']> & { money: (n: number | null) => string }) {
  const secret = (n: number | null) => (shown ? money(n) : hidden)
  const extraCost = breakdown.fees.reduce((sum, f) => sum + f.amount, 0)
  const rows = [
    ['Base Cost', money(breakdown.baseCost), 'Per Watt', secret(content.commissionPerWatt)],
    ['Extra Cost', money(extraCost), 'Lump Sum', secret(content.commissionLumpSum)],
    ['Base PPW', money(breakdown.basePpw)],
    // Has the commission in it.
    ['System PPW', secret(breakdown.systemPpw)],
  ]
  return (
    <>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1,
        }}
      >
        <Typography variant="h3">Commission</Typography>
        <Button size="small" variant="outlined" onClick={() => onShow(!shown)}>
          {shown ? 'Hide Commission' : 'Show Commission'}
        </Button>
      </Box>
      <PlainTable
        label="Commission"
        rows={rows}
        getRowId={([name]) => name}
        emptyText=""
        columns={[
          { label: 'Description', render: (r) => r[0] },
          { label: 'Amount', align: 'right', render: (r) => r[1] },
          { label: 'Commission', render: (r) => r[2] },
          { label: 'Amount', align: 'right', render: (r) => r[3] },
        ]}
      />
    </>
  )
}
