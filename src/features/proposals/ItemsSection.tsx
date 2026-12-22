import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import type { CatalogItem } from '../../api/types'
import { ListRow, RowList } from '../../components/data'
import { FormSection } from '../../components/form'
import { formatCurrency } from '../../lib/format'
import { pickedItems, type Quantities } from './newProposal'
import { QuantityField } from './QuantityField'

export interface ItemsSectionProps {
  title: string
  items: CatalogItem[]
  picked: Quantities
  onChange: (picked: Quantities) => void
  /** Opens the catalog. */
  onPick: () => void
  errors?: Record<string, string>
  hideCosts: boolean
}

/** What was picked from one catalog: Battery, Adders or Main Service. */
export function ItemsSection({
  title,
  items,
  picked,
  onChange,
  onPick,
  errors,
  hideCosts,
}: ItemsSectionProps) {
  const rows = pickedItems(items, picked)
  const total = rows.reduce((sum, { item, qty }) => sum + item.price * qty, 0)

  function remove(id: string) {
    const { [id]: _, ...others } = picked
    onChange(others)
  }

  return (
    <FormSection title={title}>
      {rows.length > 0 ? (
        <RowList label={title}>
          {rows.map(({ item, qty }) => (
            <ListRow
              key={item.id}
              title={item.name}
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
        <Button variant="outlined" onClick={onPick} aria-label={`Add or change: ${title}`}>
          Add or change
        </Button>
        {!hideCosts && rows.length > 0 && (
          <Typography variant="subtitle2" sx={{ ml: 'auto' }}>
            Total {formatCurrency(total)}
          </Typography>
        )}
      </Box>
    </FormSection>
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
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      {formatCurrency(amount)}
    </Box>
  )
}
