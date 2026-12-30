import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import MuiTextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState, type ReactNode } from 'react'
import type { CatalogItem } from '../../api/types'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import { InfoTip, ListRow, RowList } from '../../components/data'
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

/** Everything of one kind that can go in a proposal, by group or as one list from A to Z. Tick items and say how many. */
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
  const [view, setView] = useState<'groups' | 'list'>('groups')
  const [infoShown, setInfoShown] = useState(false)
  const [tried, setTried] = useState(false)
  const errors = (tried && itemErrors(chosen)) || {}

  const wanted = search.trim().toLowerCase()
  // Items with a problem stay in view, whatever the search is.
  const found = items.filter(
    (i) => errors[i.id] || `${i.name} ${i.detail} ${i.group} ${i.info ?? ''}`.toLowerCase().includes(wanted),
  )
  const hasGroups = new Set(items.map((i) => i.group)).size > 1
  const lists =
    view === 'groups'
      ? [...new Set(found.map((i) => i.group))].map((group) => ({
          name: group || title,
          items: found.filter((i) => i.group === group),
        }))
      : found.length
        ? [{ name: title, items: found.toSorted((a, b) => a.name.localeCompare(b.name)) }]
        : []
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
      <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
        <Typography role="status" variant="body2" sx={{ flex: 1 }}>
          {count} selected
        </Typography>
        {hasGroups && (
          <ToggleButtonGroup
            exclusive
            size="small"
            color="secondary"
            aria-label="Show items"
            value={view}
            onChange={(_, next: 'groups' | 'list' | null) => next && setView(next)}
          >
            <ToggleButton value="groups">By Group</ToggleButton>
            <ToggleButton value="list">A to Z</ToggleButton>
          </ToggleButtonGroup>
        )}
        {items.some((i) => i.info) && (
          <Button size="small" variant="outlined" onClick={() => setInfoShown(!infoShown)}>
            {infoShown ? 'Hide All Info' : 'Show All Info'}
          </Button>
        )}
        <Button size="small" variant="outlined" disabled={!count} onClick={() => setChosen({})}>
          Clear
        </Button>
      </Box>
      {lists.map((list) => (
        <FormSection key={list.name} title={list.name} headingLevel={3}>
          <RowList label={list.name}>
            {list.items.map((item) => (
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
                    {item.info && !infoShown && <InfoTip label={`About ${item.name}`}>{item.info}</InfoTip>}
                    <Typography
                      component="span"
                      variant="body2"
                      color="textSecondary"
                      sx={{ display: 'block' }}
                    >
                      {item.detail}
                      {!hideCosts && ` · ${formatCurrency(item.price)}`}
                    </Typography>
                    {item.info && infoShown && (
                      <Typography component="span" variant="body2" sx={{ display: 'block' }}>
                        {item.info}
                      </Typography>
                    )}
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
