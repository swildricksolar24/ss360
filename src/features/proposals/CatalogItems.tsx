import StarBorderIcon from '@mui/icons-material/StarBorderOutlined'
import StarIcon from '@mui/icons-material/Star'
import Box from '@mui/material/Box'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import type { CatalogItem } from '../../api/types'
import { clickedBeside, InfoTip, ownClicks, PlainTable, type PlainSort } from '../../components/data'
import { formatCurrency } from '../../lib/format'
import { layout, radius, size, textStyle } from '../../theme'
import { listDetail, type ItemList, type Quantities } from './newProposal'
import { QuantityField } from './QuantityField'
import type { CardsOrTable } from './ViewSwitch'

export interface CatalogItemsProps {
  list: ItemList
  /** For screen readers, e.g. the group these are from. */
  label: string
  items: CatalogItem[]
  view: CardsOrTable
  /** Says each item's group, when they aren't under its heading. */
  withGroup: boolean
  /** Shows what each item is without its info icon. */
  infoShown: boolean
  hideCosts?: boolean
  chosen: Quantities
  errors: Record<string, string>
  favorites: ReadonlySet<string>
  sort: PlainSort | null
  onSort: (columnId: string) => void
  /** The table scrolls in its box, under headings that stay. */
  stickyHead?: boolean
  onToggle: (id: string) => void
  onQuantity: (id: string, qty: string) => void
  onFavorite: (id: string) => void
}

/** Items of a catalog to pick, as cards or a table. A click anywhere on one picks it, or takes it off. */
export function CatalogItems({
  list,
  label,
  items,
  view,
  withGroup,
  infoShown,
  hideCosts,
  chosen,
  errors,
  favorites,
  sort,
  onSort,
  stickyHead,
  onToggle,
  onQuantity,
  onFavorite,
}: CatalogItemsProps) {
  const isChosen = (item: CatalogItem) => item.id in chosen
  const net = (item: CatalogItem) => formatCurrency(item.price * (Number(chosen[item.id]) || 0))

  const star = (item: CatalogItem) => (
    <Favorite name={item.name} on={favorites.has(item.id)} onClick={() => onFavorite(item.id)} />
  )
  const name = (item: CatalogItem) => (
    <>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.5 }}>
        {/* First in a table's row, where the stars line up. On a card, in its corner. */}
        {view === 'table' && <Box sx={{ flex: 'none', mt: 0.25 }}>{star(item)}</Box>}
        <FormControlLabel
          label={item.name}
          sx={{ m: 0, minWidth: 0, '& .MuiFormControlLabel-label': textStyle.small }}
          control={
            <Checkbox
              size="small"
              color="secondary"
              checked={isChosen(item)}
              onChange={() => onToggle(item.id)}
              sx={{ p: 0.5, mr: 0.5 }}
            />
          }
        />
        <Box
          sx={{
            ml: view === 'table' ? 0 : 'auto',
            display: 'flex',
            flex: 'none',
            alignItems: 'center',
            mt: 0.25,
          }}
        >
          {item.info && !infoShown && <InfoTip label={`About ${item.name}`}>{item.info}</InfoTip>}
          {view === 'cards' && star(item)}
        </Box>
      </Box>
      {item.info && infoShown && (
        <Typography variant="body2" color="textSecondary">
          {item.info}
        </Typography>
      )}
    </>
  )
  const quantity = (item: CatalogItem) =>
    isChosen(item) && (
      <Box {...ownClicks} sx={{ width: size.quantity, cursor: 'auto' }}>
        <QuantityField
          of={item.name}
          value={chosen[item.id]}
          onChange={(qty) => onQuantity(item.id, qty)}
          error={errors[item.id]}
        />
      </Box>
    )

  if (view === 'table')
    return (
      <PlainTable
        label={label}
        rows={items}
        getRowId={(item) => item.id}
        emptyText=""
        tight
        stickyHead={stickyHead}
        sort={sort}
        onSort={onSort}
        isRowPicked={isChosen}
        onRowClick={(item) => onToggle(item.id)}
        columns={[
          { label: 'Description', sortId: 'name', render: name },
          ...(withGroup
            ? [{ label: 'Group', sortId: 'group', noWrap: true, render: (item: CatalogItem) => item.group }]
            : []),
          {
            label: listDetail[list],
            sortId: 'detail',
            width: size.catalogDetail,
            render: (item) => item.detail,
          },
          {
            label: 'Qty',
            width: size.quantity,
            // Ticking an item doesn't make its row taller.
            render: (item) => <Box sx={{ minHeight: size.controlSmall }}>{quantity(item)}</Box>,
          },
          ...(hideCosts
            ? []
            : [
                {
                  label: 'Unit Cost',
                  sortId: 'price',
                  align: 'right' as const,
                  noWrap: true,
                  width: size.catalogCost,
                  render: (item: CatalogItem) => formatCurrency(item.price),
                },
                {
                  label: 'Net Cost',
                  align: 'right' as const,
                  noWrap: true,
                  width: size.catalogCost,
                  render: (item: CatalogItem) => (isChosen(item) ? net(item) : '--'),
                },
              ]),
        ]}
      />
    )
  return (
    <Box component="ul" aria-label={label} sx={gridSx}>
      {items.map((item) => (
        <Box
          key={item.id}
          component="li"
          // Its check box does the same for the keyboard.
          onClick={(event) => clickedBeside(event) && onToggle(item.id)}
          sx={{
            ...cardSx,
            ...(isChosen(item)
              ? { borderColor: 'st.accentLine', bgcolor: 'st.accentBg' }
              : { '&:hover': { borderColor: 'st.accentLine' } }),
          }}
        >
          <div>{name(item)}</div>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minHeight: size.controlSmall }}>
            <Typography variant="body2" color="textSecondary" sx={{ flex: 1 }}>
              {withGroup && `${item.group} · `}
              {item.detail}
              {!hideCosts && (
                <Box component="span" sx={{ display: 'block', color: 'text.primary', fontWeight: 600 }}>
                  {isChosen(item) ? net(item) : formatCurrency(item.price)}
                </Box>
              )}
            </Typography>
            {quantity(item)}
          </Box>
        </Box>
      ))}
    </Box>
  )
}

function Favorite({ name, on, onClick }: { name: string; on: boolean; onClick: () => void }) {
  return (
    <Tooltip title={on ? 'Remove from Favorites' : 'Add to Favorites'}>
      <IconButton
        size="small"
        aria-label={`Favorite: ${name}`}
        aria-pressed={on}
        onClick={onClick}
        sx={{ p: 0.25, color: on ? 'st.accent' : 'text.secondary' }}
      >
        {on ? <StarIcon fontSize="small" /> : <StarBorderIcon fontSize="small" />}
      </IconButton>
    </Tooltip>
  )
}

const gridSx = {
  listStyle: 'none',
  m: 0,
  p: 0,
  display: 'grid',
  gap: 1.5,
  gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${layout.itemCardMinWidth}px), 1fr))`,
} as const
const cardSx = {
  border: 1,
  borderColor: 'divider',
  borderRadius: `${radius.card}px`,
  p: 1.5,
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  gap: 1,
  cursor: 'pointer',
} as const
