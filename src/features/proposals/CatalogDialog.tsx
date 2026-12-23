import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import MuiTextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState, type ReactNode } from 'react'
import type { CatalogItem } from '../../api/types'
import { ListRow, RowList } from '../../components/data'
import { FormDialog, FormSection, type SendingState } from '../../components/form'
import { formatCurrency } from '../../lib/format'
import { itemErrors, type Quantities } from './newProposal'
import { QuantityField } from './QuantityField'

export interface CatalogDialogProps {
  /** What is being picked, e.g. "Adders". */
  title: string
  items: CatalogItem[]
  picked: Quantities
  hideCosts?: boolean
  /** Above the list, e.g. what saving does to the plans. */
  children?: ReactNode
  /** From useFormSending, when saving goes to the portal. */
  state?: SendingState
  onSave: (picked: Quantities) => void
  onClose: () => void
}

/** Everything of one kind that can go in a proposal. Tick items and say how many. */
export function CatalogDialog({
  title,
  items,
  picked,
  hideCosts,
  children,
  state,
  onSave,
  onClose,
}: CatalogDialogProps) {
  const [chosen, setChosen] = useState(picked)
  const [search, setSearch] = useState('')
  const [tried, setTried] = useState(false)
  const errors = (tried && itemErrors(chosen)) || {}

  const wanted = search.trim().toLowerCase()
  // Items with a problem stay in view, whatever the search is.
  const found = items.filter(
    (i) => errors[i.id] || `${i.name} ${i.detail} ${i.group}`.toLowerCase().includes(wanted),
  )
  const groups = [...new Set(found.map((i) => i.group))]
  const count = Object.keys(chosen).length

  function toggle(id: string, on: boolean) {
    const { [id]: _, ...others } = chosen
    setChosen(on ? { ...others, [id]: '1' } : others)
  }

  return (
    <FormDialog
      title={title}
      description="Tick what this proposal needs and enter how many."
      submitLabel="Save"
      requiredNote={false}
      dirty={JSON.stringify(chosen) !== JSON.stringify(picked)}
      onClose={onClose}
      state={state}
      failedMessage="Couldn't save the proposal. Check your connection and try again."
      onSubmit={() => {
        setTried(true)
        if (!itemErrors(chosen)) onSave(chosen)
      }}
    >
      {children}
      <MuiTextField
        fullWidth
        placeholder="Search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        slotProps={{ htmlInput: { 'aria-label': `Search ${title}` } }}
      />
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Typography role="status" variant="body2" sx={{ flex: 1 }}>
          {count} selected
        </Typography>
        <Button size="small" variant="outlined" disabled={!count} onClick={() => setChosen({})}>
          Clear
        </Button>
      </Box>
      {groups.map((group) => (
        <FormSection key={group} title={group || title} headingLevel={3}>
          <RowList label={group || title}>
            {found
              .filter((i) => i.group === group)
              .map((item) => (
                <ListRow
                  key={item.id}
                  detail={
                    <>
                      <FormControlLabel
                        label={item.name}
                        control={
                          <Checkbox
                            color="secondary"
                            checked={item.id in chosen}
                            onChange={(event) => toggle(item.id, event.target.checked)}
                          />
                        }
                      />
                      <Typography
                        component="span"
                        variant="body2"
                        color="textSecondary"
                        sx={{ display: 'block' }}
                      >
                        {item.detail}
                        {!hideCosts && ` · ${formatCurrency(item.price)}`}
                      </Typography>
                    </>
                  }
                  end={
                    item.id in chosen && (
                      <QuantityField
                        of={item.name}
                        value={chosen[item.id]}
                        onChange={(qty) => setChosen({ ...chosen, [item.id]: qty })}
                        error={errors[item.id]}
                      />
                    )
                  }
                />
              ))}
          </RowList>
        </FormSection>
      ))}
      {!found.length && <Typography>Nothing matches "{search.trim()}".</Typography>}
    </FormDialog>
  )
}
