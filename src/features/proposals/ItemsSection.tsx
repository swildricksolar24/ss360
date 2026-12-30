import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import type { CatalogItem } from '../../api/types'
import { InfoTip, ListRow, RowList } from '../../components/data'
import { formatCurrency } from '../../lib/format'
import { pickedItems, type ItemList, type Quantities } from './newProposal'
import { QuantityField } from './QuantityField'
import { ProposalSection } from './ProposalSection'

export interface ItemsSectionProps {
  list: ItemList
  title: string
  items: CatalogItem[]
  picked: Quantities
  onChange: (picked: Quantities) => void
  /** Opens the catalog. */
  onPick: () => void
  errors?: Record<string, string>
  hideCosts: boolean
  /** Above the items. */
  children?: ReactNode
}

/** What was picked from one catalog: Battery, Adders or Main Service. */
export function ItemsSection({
  list,
  title,
  items,
  picked,
  onChange,
  onPick,
  errors,
  hideCosts,
  children,
}: ItemsSectionProps) {
  const rows = pickedItems(items, picked)
  const total = rows.reduce((sum, { item, qty }) => sum + item.price * qty, 0)

  function remove(id: string) {
    const { [id]: _, ...others } = picked
    onChange(others)
  }

  return (
    <ProposalSection part={list} title={title}>
      {children}
      {rows.length > 0 ? (
        <RowList label={title}>
          {rows.map(({ item, qty }) => (
            <ListRow
              key={item.id}
              title={
                <>
                  {item.name} {item.info && <InfoTip label={`About ${item.name}`}>{item.info}</InfoTip>}
                </>
              }
              detail={hideCosts ? item.detail : `${item.detail} · ${formatCurrency(item.price)}`}
              end={
                <>
                  <QuantityField
                    of={item.name}
                    value={picked[item.id]}
                    onChange={(text) => onChange({ ...picked, [item.id]: text })}
                    error={errors?.[item.id]}
                  />
                  {!hideCosts && <Money amount={item.price * qty} />}
                  <IconButton aria-label={`Remove ${item.name}`} onClick={() => remove(item.id)}>
                    <DeleteOutlineIcon />
                  </IconButton>
                </>
              }
            />
          ))}
        </RowList>
      ) : (
        <Typography color="textSecondary">None added.</Typography>
      )}
      <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Button variant="outlined" onClick={onPick} aria-label={`Add or Change: ${title}`}>
          Add or Change
        </Button>
        {!hideCosts && rows.length > 0 && (
          <Typography variant="subtitle2" sx={{ ml: 'auto' }}>
            Total {formatCurrency(total)}
          </Typography>
        )}
      </Box>
    </ProposalSection>
  )
}

function Money({ amount }: { amount: number }) {
  return (
    <Box
      component="span"
      sx={{
        minWidth: { sm: 100 },
        textAlign: 'right',
        typography: 'subtitle2',
      }}
    >
      {formatCurrency(amount)}
    </Box>
  )
}
