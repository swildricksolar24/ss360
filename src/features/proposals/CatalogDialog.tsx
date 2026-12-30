import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import ButtonBase from '@mui/material/ButtonBase'
import Card from '@mui/material/Card'
import Divider from '@mui/material/Divider'
import FormControlLabel from '@mui/material/FormControlLabel'
import type { Theme } from '@mui/material/styles'
import Switch from '@mui/material/Switch'
import MuiTextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import type { CatalogItem } from '../../api/types'
import { CountBadge, type PlainSort, type TableFilter } from '../../components/data'
import { applyFilters, compareValues, noFilters, orderLabels } from '../../components/data/tableFilters'
import { FilterTool, SortTool } from '../../components/data/TableTools'
import { FormDialog, FormSection, type SendingState } from '../../components/form'
import { formatCurrency } from '../../lib/format'
import { useKeptChoice } from '../../lib/useKeptChoice'
import { navItemSx } from '../../layout/navItemSx'
import { layout, size, textStyle } from '../../theme'
import { goToSection, useSectionOnScreen } from '../accounts/useSectionOnScreen'
import { CatalogItems } from './CatalogItems'
import { itemErrors, listDetail, listTitles, type ItemList, type Quantities } from './newProposal'
import { useFavorites } from './useFavorites'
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

/** What the window lists: everything, or only some of it. */
const places = ['All', 'Favorites', 'Selected'] as const
type Place = (typeof places)[number]
/** The menu has no All: one of these clicked again, or any of the groups, brings everything back. */
const menuPlaces = ['Favorites', 'Selected'] as const

const anchorOf = (group: number) => `catalog-group-${group}`
const byName: PlainSort = { columnId: 'name', direction: 'asc' }
const sortValues: Record<string, (item: CatalogItem) => string | number> = {
  name: (i) => i.name,
  group: (i) => i.group,
  detail: (i) => i.detail,
  price: (i) => i.price,
}

/**
 * Everything of one kind that can go in a proposal, under its groups: the menu goes to one of them and
 * lights the one being read. It also shows only the favorites, or what is already picked. Without By
 * Group, everything is in one list. Search, Filter and Sort work on all of it.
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
  const compact = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'))
  const [chosen, setChosen] = useState(picked)
  const [favorites, toggleFavorite] = useFavorites(list)
  const [search, setSearch] = useState('')
  const [place, setPlace] = useState<Place>('All')
  const [filterState, setFilterState] = useState(noFilters)
  const [sorted, setSorted] = useState<PlainSort | null>(null)
  const [view, setView] = useCardsOrTable('catalog')
  const [arranged, setArranged] = useKeptChoice('ss360.view.catalogGroups', ['groups', 'one list'])
  const byGroup = arranged === 'groups'
  const [infoShown, setInfoShown] = useState(false)
  const [tried, setTried] = useState(false)
  const errors = (tried && itemErrors(chosen)) || {}

  // What scrolls. Each search, and each way to look at the list, starts from the top.
  const [listBox, setListBox] = useState<HTMLElement | null>(null)
  useEffect(() => {
    if (listBox) listBox.scrollTop = 0
  }, [listBox, place, search, filterState, sorted, arranged, view])

  // Batteries have no groups of their own, so they go by who makes them.
  const grouped = items.some((i) => i.group)
  const groupOf = (item: CatalogItem) => (grouped ? item.group : item.detail)
  const groups = [...new Set(items.map(groupOf))]

  const filters: TableFilter<CatalogItem>[] = [
    // With groups, the menu does this.
    ...(grouped && !byGroup
      ? [{ id: 'group', label: 'Group', value: (i: CatalogItem) => i.group || null }]
      : []),
    ...(grouped || !byGroup
      ? [{ id: 'detail', label: listDetail[list], value: (i: CatalogItem) => i.detail }]
      : []),
    ...(hideCosts ? [] : [{ id: 'price', label: 'Unit Cost', choices: priceChoices }]),
  ]
  // Without their groups, by name: the catalog's own order would look like none.
  const usualSort = byGroup ? null : byName
  const sort = sorted ?? usualSort
  const changeSort = (next: PlainSort | null) =>
    setSorted(
      next?.columnId === usualSort?.columnId && next?.direction === usualSort?.direction ? null : next,
    )
  const sortColumns = [
    { id: 'name', label: 'Description' },
    ...(grouped && !byGroup ? [{ id: 'group', label: 'Group' }] : []),
    { id: 'detail', label: listDetail[list] },
    ...(hideCosts ? [] : [{ id: 'price', label: 'Unit Cost' }]),
  ].map((c) => ({ ...c, orders: orderLabels(items.slice(0, 1).map(sortValues[c.id])) }))

  const wanted = search.trim().toLowerCase()
  const found = items.filter((i) =>
    `${i.name} ${i.detail} ${i.group} ${i.info ?? ''}`.toLowerCase().includes(wanted),
  )
  const isChosen = (item: CatalogItem) => item.id in chosen
  const isAt: Record<Place, (item: CatalogItem) => boolean> = {
    All: () => true,
    Favorites: (i) => favorites.has(i.id),
    Selected: isChosen,
  }
  const matching = applyFilters(found, filters, filterState)
  const shown = matching.filter(isAt[place])
  if (sort) {
    const value = sortValues[sort.columnId]
    shown.sort((a, b) => compareValues(value(a), value(b), sort.direction))
  }
  const cost = items.reduce((sum, i) => sum + i.price * (Number(chosen[i.id]) || 0), 0)
  const count = Object.keys(chosen).length

  // The menu lights the group being read.
  const [onScreen, pickGroup] = useSectionOnScreen(
    groups.map((_, i) => anchorOf(i)),
    byGroup && place === 'All',
    listBox,
  )
  function goToGroup(group: number) {
    // From Favorites or Selected, everything is back before going there.
    flushSync(() => setPlace('All'))
    pickGroup(anchorOf(group))
    goToSection(anchorOf(group))
  }

  function toggle(id: string) {
    const { [id]: before, ...others } = chosen
    setChosen(before === undefined ? { ...others, [id]: '1' } : others)
  }

  const listOf = (label: string, rows: CatalogItem[]) => (
    <CatalogItems
      list={list}
      label={label}
      items={rows}
      view={view}
      withGroup={grouped && !byGroup}
      infoShown={infoShown}
      hideCosts={hideCosts}
      chosen={chosen}
      errors={errors}
      favorites={favorites}
      sort={sort}
      onSort={(columnId) =>
        changeSort({
          columnId,
          direction: sort?.columnId === columnId && sort.direction === 'asc' ? 'desc' : 'asc',
        })
      }
      stickyHead={!byGroup}
      onToggle={toggle}
      onQuantity={(id, qty) => setChosen({ ...chosen, [id]: qty })}
      onFavorite={toggleFavorite}
    />
  )
  const nothing = !shown.length && (
    <Typography sx={{ p: byGroup ? 0 : 2 }}>
      {place === 'Favorites' && !favorites.size
        ? 'No favorites yet. Click the star on an item to keep it here.'
        : place === 'Selected' && !count
          ? 'Nothing selected yet.'
          : wanted
            ? `Nothing matches "${search.trim()}"${place === 'All' ? '' : ` in ${place}`}.`
            : 'Nothing matches these filters.'}
    </Typography>
  )
  const summary = (
    <>
      <Typography role="status" variant="subtitle2">
        {count} selected
        {!hideCosts && (
          // On the menu's narrow card, under the count.
          <Box component="span" sx={{ display: byGroup ? 'block' : 'inline', ml: byGroup ? 0 : 1.5 }}>
            {formatCurrency(cost)}
          </Box>
        )}
      </Typography>
      <Button
        size="small"
        color="secondary"
        disabled={!count}
        onClick={() => setChosen({})}
        sx={{ ml: byGroup ? 'auto' : 0, minWidth: 0 }}
      >
        Clear
      </Button>
    </>
  )

  return (
    <FormDialog
      title={title}
      description="Pick what this proposal needs and enter how many."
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
        setFilterState(noFilters)
        setPlace('Selected')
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
            setPlace('All')
          }}
          slotProps={{ htmlInput: { 'aria-label': `Search ${title}` } }}
          sx={{ flex: '1 1 200px' }}
        />
        <FilterTool
          label={title}
          filters={filters}
          rows={found.filter(isAt[place])}
          state={filterState}
          onChange={setFilterState}
          compact={compact}
        />
        <SortTool
          label={title}
          columns={sortColumns}
          sort={sort}
          initial={usualSort}
          onChange={changeSort}
          compact={compact}
        />
        {items.some((i) => i.info) && (
          <Button variant="outlined" onClick={() => setInfoShown(!infoShown)}>
            {infoShown ? 'Hide Info' : 'Show Info'}
          </Button>
        )}
        <FormControlLabel
          label="By Group"
          sx={{ m: 0, '& .MuiFormControlLabel-label': textStyle.small }}
          control={
            <Switch
              size="small"
              color="secondary"
              checked={byGroup}
              onChange={(event) => {
                setArranged(event.target.checked ? 'groups' : 'one list')
                // Each has filters and columns the other hasn't.
                setFilterState(noFilters)
                setSorted(null)
              }}
              sx={{ mr: 0.5 }}
            />
          }
        />
        <ViewSwitch label="Show items as" value={view} onChange={setView} />
      </Box>
      {byGroup ? (
        <Box
          sx={{
            ...restSx,
            display: 'grid',
            gap: 2,
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              md: `${layout.catalogMenuWidth}px minmax(0, 1fr)`,
            },
            gridTemplateRows: { xs: 'auto minmax(0, 1fr)', md: 'minmax(0, 1fr)' },
          }}
        >
          <Card sx={{ alignSelf: 'start', maxHeight: '100%', display: 'flex', flexDirection: 'column' }}>
            <Box sx={summarySx}>{summary}</Box>
            <GroupMenu
              label={`${title} groups`}
              place={place}
              current={place === 'All' ? onScreen : undefined}
              // Counted with the search and filters.
              entries={[
                ...menuPlaces.map((at) => ({ name: at, rows: matching.filter(isAt[at]) })),
                ...groups.map((group, i) => ({
                  name: group,
                  anchor: anchorOf(i),
                  rows: matching.filter((item) => groupOf(item) === group),
                  onClick: () => goToGroup(i),
                })),
              ]}
              isChosen={isChosen}
              onPlace={(at) => {
                // Clicked again, it's off, and everything is back.
                setPlace(at === place ? 'All' : at)
                if (listBox) listBox.scrollTop = 0
              }}
            />
          </Card>
          <Box
            ref={setListBox}
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
              minWidth: 0,
              overflowY: 'auto',
              // Stops level with the menu, a thin gap below the search, and scrolls down to the buttons.
              mb: { xs: -1.5, sm: -2 },
              pb: 2,
              '& > *': { flexShrink: 0 },
            }}
          >
            {groups.map((group, i) => {
              const rows = shown.filter((item) => groupOf(item) === group)
              return (
                rows.length > 0 && (
                  <Box key={group} id={anchorOf(i)} tabIndex={-1} sx={{ outline: 0 }}>
                    <FormSection title={group} headingLevel={3}>
                      {listOf(group, rows)}
                    </FormSection>
                  </Box>
                )
              )
            })}
            {nothing}
          </Box>
        </Box>
      ) : (
        <Card sx={{ ...restSx, display: 'flex', flexDirection: 'column' }}>
          <Box sx={summarySx}>
            {summary}
            <ToggleButtonGroup
              exclusive
              size="small"
              color="secondary"
              aria-label="Show"
              value={place}
              onChange={(_, at: Place | null) => at && setPlace(at)}
              sx={{ ml: 'auto', '& .MuiToggleButton-root': { px: 1.25 } }}
            >
              {places.map((at) => (
                <ToggleButton key={at} value={at}>
                  {at} ({matching.filter(isAt[at]).length})
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </Box>
          <Box
            ref={setListBox}
            sx={{ flex: 1, minHeight: 0, overflow: 'auto', px: 2, py: view === 'table' ? 0 : 2 }}
          >
            {shown.length > 0 && listOf(title, shown)}
            {nothing}
          </Box>
        </Card>
      )}
    </FormDialog>
  )
}

interface MenuEntry {
  name: string
  rows: CatalogItem[]
  /** A group's place in the list. Without one, the entry is a place of its own. */
  anchor?: string
  onClick?: () => void
}

/** Favorites and Selected, then the groups. On a phone it's a row that scrolls sideways. */
function GroupMenu(props: {
  label: string
  entries: MenuEntry[]
  place: Place
  /** The group being read, by its anchor. */
  current?: string
  isChosen: (item: CatalogItem) => boolean
  onPlace: (place: Place) => void
}) {
  const { place, current } = props
  const lit = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    lit.current?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }, [place, current])
  return (
    <Box
      component="nav"
      aria-label={props.label}
      sx={{ display: 'flex', flexDirection: { md: 'column' }, gap: 0.5, overflow: 'auto', p: 1 }}
    >
      {props.entries.map(({ name, rows, anchor, onClick }, i) => {
        const on = anchor ? anchor === current : name === place
        const ticked = rows.filter(props.isChosen).length
        return (
          <Fragment key={anchor ?? name}>
            {i === menuPlaces.length && <Divider sx={{ display: { xs: 'none', md: 'block' }, my: 0.5 }} />}
            <ButtonBase
              ref={on ? lit : undefined}
              aria-current={anchor && on ? 'true' : undefined}
              aria-pressed={anchor ? undefined : on}
              aria-label={`${name}: ${rows.length} ${rows.length === 1 ? 'item' : 'items'}, ${ticked} selected`}
              className={on ? 'active' : undefined}
              // Nothing to go to when a search or filter leaves a group empty.
              disabled={Boolean(anchor) && !rows.length}
              onClick={onClick ?? (() => props.onPlace(name as Place))}
              sx={{
                ...navItemSx,
                gap: 1,
                px: 1.5,
                minHeight: size.controlSmall,
                '&.Mui-disabled': { opacity: 0.5 },
              }}
            >
              <Box component="span" sx={{ flex: 1, textAlign: 'left' }}>
                {name}
              </Box>
              {ticked > 0 && name !== 'Selected' && <CountBadge count={ticked} />}
              <Box component="span" sx={{ ...textStyle.tiny, color: 'text.secondary' }}>
                {rows.length}
              </Box>
            </ButtonBase>
          </Fragment>
        )
      })}
    </Box>
  )
}

const priceChoices = [
  { label: 'Any', test: () => true },
  { label: 'Under $1,000', test: (i: CatalogItem) => i.price < 1000 },
  { label: '$1,000 to $4,999', test: (i: CatalogItem) => i.price >= 1000 && i.price < 5000 },
  { label: '$5,000 and over', test: (i: CatalogItem) => i.price >= 5000 },
]

/** The rest of the window. Only the items scroll, unless the window is too short for that. */
const restSx = { flex: '1 0 0', minHeight: layout.catalogListMinHeight } as const
const summarySx = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  columnGap: 1,
  px: 2,
  py: 1,
  borderBottom: 1,
  borderColor: 'divider',
} as const
