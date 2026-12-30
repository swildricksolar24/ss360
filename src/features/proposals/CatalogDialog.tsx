import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import ButtonBase from '@mui/material/ButtonBase'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import MuiTextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState, type ReactNode } from 'react'
import type { CatalogItem } from '../../api/types'
import { CountBadge, InfoTip, PlainTable } from '../../components/data'
import { FormDialog, FormSection, type SendingState } from '../../components/form'
import { formatCurrency } from '../../lib/format'
import { navItemSx } from '../../layout/navItemSx'
import { layout, radius, size, textStyle } from '../../theme'
import { itemErrors, listDetail, listTitles, type ItemList, type Quantities } from './newProposal'
import { QuantityField } from './QuantityField'
import { useCardsOrTable, ViewSwitch } from './ViewSwitch'

export interface CatalogDialogProps {
  /** What is being picked. */
  list: ItemList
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

const all = 'All'
const selected = 'Selected'

/**
 * Everything of one kind that can go in a proposal. The menu goes straight to one group, or to what is
 * already picked; Search looks through all of them. Tick items and say how many.
 */
export function CatalogDialog({
  list,
  items,
  picked,
  hideCosts,
  children,
  state,
  onSave,
  onClose,
}: CatalogDialogProps) {
  const title = listTitles[list]
  const [chosen, setChosen] = useState(picked)
  const [search, setSearch] = useState('')
  const [place, setPlace] = useState(all)
  const [view, setView] = useCardsOrTable('catalog')
  const [infoShown, setInfoShown] = useState(false)
  const [tried, setTried] = useState(false)
  const errors = (tried && itemErrors(chosen)) || {}

  // Batteries have no groups of their own, so they go by who makes them.
  const grouped = items.some((i) => i.group)
  const groupOf = (item: CatalogItem) => (grouped ? item.group : item.detail)
  const groups = [...new Set(items.map(groupOf))]
  const wanted = search.trim().toLowerCase()
  const found = items.filter((i) =>
    `${i.name} ${i.detail} ${i.group} ${i.info ?? ''}`.toLowerCase().includes(wanted),
  )
  const isChosen = (item: CatalogItem) => item.id in chosen
  const itemsAt = (at: string) =>
    found.filter((i) => (at === all ? true : at === selected ? isChosen(i) : groupOf(i) === at))
  const shown = itemsAt(place)
  const cost = items.reduce((sum, i) => sum + i.price * (Number(chosen[i.id]) || 0), 0)
  const count = Object.keys(chosen).length

  function toggle(id: string, on: boolean) {
    const { [id]: _, ...others } = chosen
    setChosen(on ? { ...others, [id]: '1' } : others)
  }

  const about = (item: CatalogItem) => (
    <>
      {item.info && !infoShown && <InfoTip label={`About ${item.name}`}>{item.info}</InfoTip>}
      {item.info && infoShown && (
        <Typography component="span" variant="body2" color="textSecondary" sx={{ display: 'block' }}>
          {item.info}
        </Typography>
      )}
    </>
  )
  const tick = (item: CatalogItem) => (
    <FormControlLabel
      label={item.name}
      sx={{ m: 0, '& .MuiFormControlLabel-label': textStyle.small }}
      control={
        <Checkbox
          size="small"
          color="secondary"
          checked={isChosen(item)}
          onChange={(event) => toggle(item.id, event.target.checked)}
          sx={{ p: 0.5, mr: 0.5 }}
        />
      }
    />
  )
  const quantity = (item: CatalogItem) =>
    isChosen(item) && (
      <QuantityField
        of={item.name}
        value={chosen[item.id]}
        onChange={(qty) => setChosen({ ...chosen, [item.id]: qty })}
        error={errors[item.id]}
      />
    )
  const net = (item: CatalogItem) => formatCurrency(item.price * (Number(chosen[item.id]) || 0))

  const table = (group: string) => (
    <PlainTable
      label={group}
      rows={shown.filter((i) => groupOf(i) === group)}
      getRowId={(item) => item.id}
      emptyText=""
      tight
      columns={[
        {
          label: 'Description',
          render: (item) => (
            <>
              {tick(item)}
              {about(item)}
            </>
          ),
        },
        { label: listDetail[list], width: size.catalogDetail, render: (item) => item.detail },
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
  const cards = (group: string) => (
    <Box component="ul" aria-label={group} sx={gridSx}>
      {shown
        .filter((i) => groupOf(i) === group)
        .map((item) => (
          <Box
            key={item.id}
            component="li"
            sx={{
              ...cardSx,
              ...(isChosen(item) && { borderColor: 'st.accentLine', bgcolor: 'st.accentBg' }),
            }}
          >
            <Box sx={{ display: 'flex', flexWrap: infoShown ? 'wrap' : undefined, alignItems: 'flex-start' }}>
              <Box sx={{ flex: '1 1 0', minWidth: infoShown ? '100%' : 0 }}>{tick(item)}</Box>
              {about(item)}
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minHeight: size.controlSmall }}>
              <Typography variant="body2" color="textSecondary" sx={{ flex: 1 }}>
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

  return (
    <FormDialog
      title={title}
      description="Tick what this proposal needs and enter how many."
      size="lg"
      submitLabel="Save"
      dirty={JSON.stringify(chosen) !== JSON.stringify(picked)}
      onClose={onClose}
      state={state}
      failedMessage="Couldn't save the proposal. Check your connection and try again."
      onSubmit={() => {
        setTried(true)
        if (!itemErrors(chosen)) return onSave(chosen)
        // A problem can't be fixed while it's out of sight.
        setSearch('')
        setPlace(selected)
      }}
    >
      {children}
      <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
        <MuiTextField
          size="small"
          placeholder={`Search all ${items.length}`}
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPlace(all)
          }}
          slotProps={{ htmlInput: { 'aria-label': `Search ${title}` } }}
          sx={{ flex: '1 1 240px' }}
        />
        {items.some((i) => i.info) && (
          <Button size="small" variant="outlined" onClick={() => setInfoShown(!infoShown)}>
            {infoShown ? 'Hide All Info' : 'Show All Info'}
          </Button>
        )}
        <Button size="small" variant="outlined" disabled={!count} onClick={() => setChosen({})}>
          Clear
        </Button>
        <ViewSwitch label="Show items as" value={view} onChange={setView} />
      </Box>
      <Box
        sx={{
          display: 'grid',
          alignItems: 'start',
          gap: 2,
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            md: `${layout.catalogMenuWidth}px minmax(0, 1fr)`,
          },
        }}
      >
        <Box
          component="nav"
          aria-label={`${title} groups`}
          sx={{
            // Stays while the items scroll. On a phone it's a row over them that scrolls sideways.
            position: 'sticky',
            top: 0,
            zIndex: 1,
            display: 'flex',
            flexDirection: { md: 'column' },
            gap: 0.5,
            overflowX: 'auto',
            p: 1,
            bgcolor: 'st.panel',
            border: 1,
            borderColor: 'divider',
            borderRadius: `${radius.card}px`,
          }}
        >
          {[all, selected, ...groups].map((at) => {
            const here = itemsAt(at).length
            const ticked = itemsAt(at).filter(isChosen).length
            return (
              <ButtonBase
                key={at}
                aria-current={at === place ? 'true' : undefined}
                aria-label={`${at}: ${here} ${here === 1 ? 'item' : 'items'}, ${ticked} selected`}
                className={at === place ? 'active' : undefined}
                onClick={() => setPlace(at)}
                sx={{ ...navItemSx, gap: 1, px: 1.5, minHeight: size.controlSmall }}
              >
                <Box component="span" sx={{ flex: 1, textAlign: 'left' }}>
                  {at}
                </Box>
                {ticked > 0 && at !== selected && <CountBadge count={ticked} />}
                <Box component="span" sx={{ ...textStyle.tiny, color: 'text.secondary' }}>
                  {here}
                </Box>
              </ButtonBase>
            )
          })}
        </Box>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
          <Typography role="status" variant="subtitle2">
            {count} selected
            {!hideCosts && count > 0 && ` · ${formatCurrency(cost)}`}
          </Typography>
          {groups
            .filter((group) => shown.some((i) => groupOf(i) === group))
            .map((group) => (
              <FormSection key={group} title={group} headingLevel={3}>
                {view === 'table' ? table(group) : cards(group)}
              </FormSection>
            ))}
          {!shown.length && (
            <Typography>
              {wanted
                ? `Nothing matches "${search.trim()}"${place === all ? '' : ` in ${place}`}.`
                : 'Nothing selected yet.'}
            </Typography>
          )}
        </Box>
      </Box>
    </FormDialog>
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
} as const
