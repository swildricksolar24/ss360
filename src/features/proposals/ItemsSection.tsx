import AddIcon from '@mui/icons-material/Add'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import type { CatalogItem } from '../../api/types'
import { InfoTip, PlainTable } from '../../components/data'
import { formatCurrency } from '../../lib/format'
import { layout, radius, textStyle } from '../../theme'
import { listAdd, listDetail, listTitles, pickedItems, type ItemList, type Quantities } from './newProposal'
import { QuantityField } from './QuantityField'
import { ProposalSection } from './ProposalSection'
import { useCardsOrTable, ViewSwitch, type CardsOrTable } from './ViewSwitch'

export interface ItemsSectionProps {
  list: ItemList
  items: CatalogItem[]
  picked: Quantities
  onChange: (picked: Quantities) => void
  /** Opens the catalog. */
  onPick: () => void
  errors?: Record<string, string>
  hideCosts: boolean
  /** At the right of the buttons, before Cards and Table. */
  tools?: ReactNode
}

/** What was picked from one catalog (Battery, Adders or Main Service), as cards or a table. */
export function ItemsSection({
  list,
  items,
  picked,
  onChange,
  onPick,
  errors,
  hideCosts,
  tools,
}: ItemsSectionProps) {
  const title = listTitles[list]
  const [view, setView] = useCardsOrTable(list)
  const rows = pickedItems(items, picked)
  const quantity = ({ item }: ItemRow) => (
    <QuantityField
      of={item.name}
      value={picked[item.id]}
      onChange={(text) => onChange({ ...picked, [item.id]: text })}
      error={errors?.[item.id]}
    />
  )
  const remove = ({ item }: ItemRow) => (
    <Tooltip title="Remove">
      <IconButton
        size="small"
        aria-label={`Remove ${item.name}`}
        onClick={() => {
          const { [item.id]: _, ...others } = picked
          onChange(others)
        }}
      >
        <DeleteOutlineIcon fontSize="small" />
      </IconButton>
    </Tooltip>
  )

  return (
    <ProposalSection part={list} title={title}>
      <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
        <Button
          variant="outlined"
          size="small"
          startIcon={rows.length ? undefined : <AddIcon />}
          onClick={onPick}
          aria-label={rows.length ? `Modify: ${title}` : undefined}
        >
          {rows.length ? 'Modify' : listAdd[list]}
        </Button>
        <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
          {tools}
          {rows.length > 0 && <ViewSwitch label={`Show ${title} as`} value={view} onChange={setView} />}
        </Box>
      </Box>
      {rows.length > 0 && (
        <ItemRows
          list={list}
          rows={rows}
          view={view}
          hideCosts={hideCosts}
          quantity={quantity}
          remove={remove}
        />
      )}
    </ProposalSection>
  )
}

interface ItemRow {
  item: Pick<CatalogItem, 'id' | 'name' | 'detail' | 'price' | 'info'>
  qty: number
}

export interface ItemRowsProps {
  list: ItemList
  rows: ItemRow[]
  view: CardsOrTable
  hideCosts: boolean
  /** A field to change it. Left out where it's only read. */
  quantity?: (row: ItemRow) => ReactNode
  remove?: (row: ItemRow) => ReactNode
}

/** The items on a proposal, as cards or a table: with fields while it can change, or to read. */
export function ItemRows({ list, rows, view, hideCosts, quantity, remove }: ItemRowsProps) {
  const title = listTitles[list]
  const total = formatCurrency(rows.reduce((sum, { item, qty }) => sum + item.price * qty, 0))
  const name = ({ item }: ItemRow) => (
    <>
      {item.name} {item.info && <InfoTip label={`About ${item.name}`}>{item.info}</InfoTip>}
    </>
  )
  if (view === 'table')
    return (
      <PlainTable
        label={title}
        rows={rows}
        getRowId={({ item }) => item.id}
        emptyText=""
        columns={[
          { label: 'Description', render: name, total: hideCosts ? undefined : 'Total' },
          { label: listDetail[list], render: ({ item }) => item.detail },
          { label: 'Qty', render: quantity ?? (({ qty }) => qty) },
          ...(hideCosts
            ? []
            : [
                {
                  label: 'Unit Cost',
                  align: 'right' as const,
                  noWrap: true,
                  render: ({ item }: ItemRow) => formatCurrency(item.price),
                },
                {
                  label: 'Net Cost',
                  align: 'right' as const,
                  noWrap: true,
                  render: ({ item, qty }: ItemRow) => formatCurrency(item.price * qty),
                  total,
                },
              ]),
          ...(remove ? [{ label: 'Actions', align: 'right' as const, render: remove }] : []),
        ]}
      />
    )
  return (
    <>
      <Box component="ul" aria-label={title} sx={itemGridSx}>
        {rows.map((row) => (
          <Box key={row.item.id} component="li" sx={itemCardSx}>
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
              <Box sx={{ ...textStyle.label, flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
                {name(row)}
                <Typography variant="body2" color="textSecondary">
                  {row.item.detail}
                  {!hideCosts && ` · ${formatCurrency(row.item.price)}`}
                </Typography>
              </Box>
              {remove?.(row)}
            </Box>
            <Box sx={itemCardEndSx}>
              {quantity ? (
                quantity(row)
              ) : (
                <Typography component="span" variant="body2">
                  Qty {row.qty}
                </Typography>
              )}
              {!hideCosts && (
                <Typography component="span" variant="subtitle2">
                  {formatCurrency(row.item.price * row.qty)}
                </Typography>
              )}
            </Box>
          </Box>
        ))}
      </Box>
      {!hideCosts && (
        <Typography variant="subtitle2" sx={{ textAlign: 'right' }}>
          Total {total}
        </Typography>
      )}
    </>
  )
}

const itemGridSx = {
  listStyle: 'none',
  m: 0,
  p: 0,
  display: 'grid',
  gap: 1.5,
  gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${layout.itemCardMinWidth}px), 1fr))`,
} as const
const itemCardSx = {
  border: 1,
  borderColor: 'divider',
  borderRadius: `${radius.card}px`,
  p: 1.5,
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  gap: 1.5,
} as const
const itemCardEndSx = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 1,
} as const
