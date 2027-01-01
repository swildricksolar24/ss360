import Add from '@mui/icons-material/Add'
import EditOutlined from '@mui/icons-material/EditOutlined'
import DownloadIcon from '@mui/icons-material/FileDownloadOutlined'
import OpenInNew from '@mui/icons-material/OpenInNew'
import Visibility from '@mui/icons-material/VisibilityOutlined'
import VisibilityOff from '@mui/icons-material/VisibilityOffOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import type { SavedProposal, Site } from '../../api/types'
import { PageTabs, StatusChip } from '../../components/data'
import { formatCurrency, formatNumber } from '../../lib/format'
import { designStudioUrl } from '../../lib/paths'
import { layout, radius, size, textStyle } from '../../theme'
import { MapPreview } from '../sites/MapPreview'
import { hasSystem, systemTitle } from './newProposal'
import type { ProposalEditing } from './ProposalDetails'
import type { EditPart } from './ProposalPartDialog'

export type WorkspaceTab = 'proposal' | 'plans' | 'order'

export interface ProposalWorkspaceProps {
  tab: WorkspaceTab
  onTab: (tab: WorkspaceTab) => void
  saved: SavedProposal
  site: Site
  hideCosts: boolean
  onHideCosts: (hide: boolean) => void
  commissionShown: boolean
  onShowCommission: (shown: boolean) => void
  /** Left out when the proposal can't change: the parts are then only to read. */
  editing?: ProposalEditing
  /** The proposal's files, under everything else on the Proposal tab. */
  files?: ReactNode
  /** The Plans tab: the plans side by side, or how to get some. */
  plans: ReactNode
  /** The Order tab, once a plan is accepted: its documents, files, notes and acknowledgement. */
  order?: ReactNode
  onDownloadDesign: () => void
  onDesignRequest?: () => void
}

/**
 * The proposal as one workspace, from the Figma "Creating Proposal - 2.0" and "Generate Plans - 2.0"
 * frames. Tabs split the proposal, its plans and its order. On the Proposal tab the map and a tile for
 * each part sit beside what the system makes and costs, so a change shows up at once.
 */
export function ProposalWorkspace({
  tab,
  onTab,
  saved,
  site,
  hideCosts,
  onHideCosts,
  commissionShown,
  onShowCommission,
  editing,
  files,
  plans,
  order,
  onDownloadDesign,
  onDesignRequest,
}: ProposalWorkspaceProps) {
  const tabs = [
    { value: 'proposal' as const, label: 'Proposal' },
    { value: 'plans' as const, label: 'Plans', count: saved.plans.length },
    ...(order ? [{ value: 'order' as const, label: 'Order' }] : []),
  ]
  return (
    <Box sx={{ display: 'grid', gap: 1.5, minWidth: 0 }}>
      <PageTabs label="Proposal" tabs={tabs} value={tab} onChange={onTab} />
      <Box
        role="tabpanel"
        aria-label={tabs.find((t) => t.value === tab)?.label}
        // The columns go by the room beside the menus, not the window's.
        sx={{ minWidth: 0, containerType: 'inline-size' }}
      >
        {tab === 'proposal' && (
          <Box
            sx={{
              display: 'grid',
              gap: 1.5,
              alignItems: 'start',
              gridTemplateColumns: {
                xs: 'minmax(0, 1fr)',
                [`@${layout.proposalWorkspaceColumns}`]: 'minmax(0, 1fr) minmax(0, 1fr)',
              },
            }}
          >
            <Box sx={{ display: 'grid', gap: 1.5, minWidth: 0 }}>
              <DesignCard
                saved={saved}
                site={site}
                onDownloadDesign={onDownloadDesign}
                onDesignRequest={onDesignRequest}
              />
              <PartTiles saved={saved} editing={editing} />
            </Box>
            <Box sx={{ display: 'grid', gap: 1.5, minWidth: 0 }}>
              <SystemSummary saved={saved} site={site} />
              <CostBar
                saved={saved}
                hideCosts={hideCosts}
                onHideCosts={onHideCosts}
                commissionShown={commissionShown}
                onShowCommission={onShowCommission}
                onEditCommission={editing && (() => editing.onEdit('commission'))}
              />
            </Box>
            {files && <Box sx={{ gridColumn: '1 / -1', minWidth: 0 }}>{files}</Box>}
          </Box>
        )}
        {tab === 'plans' && plans}
        {tab === 'order' && order}
      </Box>
    </Box>
  )
}

function DesignCard({
  saved,
  site,
  onDownloadDesign,
  onDesignRequest,
}: Pick<ProposalWorkspaceProps, 'saved' | 'site' | 'onDownloadDesign' | 'onDesignRequest'>) {
  return (
    <Card component="section" aria-label="Design" sx={{ p: 1.5, display: 'grid', gap: 1.5 }}>
      <MapPreview address={site.address} height={size.proposalMapHeight} />
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
        <StatusChip label={saved.proposal.designStatus} />
        <Box sx={{ flex: 1 }} />
        {onDesignRequest && (
          <Button size="small" variant="outlined" onClick={onDesignRequest}>
            Design Request
          </Button>
        )}
        <Button size="small" variant="outlined" startIcon={<DownloadIcon />} onClick={onDownloadDesign}>
          Download
        </Button>
        <Button
          size="small"
          variant="contained"
          href={designStudioUrl}
          target="_blank"
          rel="noreferrer"
          endIcon={<OpenInNew />}
        >
          Design Studio
        </Button>
      </Box>
    </Card>
  )
}

/** What each tile opens, and what it says is on the proposal now. */
function tilesFor({ content, breakdown, equipment }: SavedProposal) {
  const names = (part: string) =>
    equipment
      .filter((e) => e.part === part)
      .map((e) => `${e.name} (${e.qty})`)
      .join(', ')
  const panels = breakdown.arrays.reduce((n, a) => n + a.qty, 0)
  const kw = breakdown.arrays.reduce((n, a) => n + a.kw, 0)
  const allowances = content.allowances.reduce((n, a) => n + a.amount, 0)
  const payment = [
    content.downPayment && `Down payment ${formatCurrency(content.downPayment)}`,
    content.rebateCode && `Rebate ${content.rebateCode}`,
    (content.consultantDiscount || content.dealerDiscount) && 'Discounts',
  ].filter(Boolean)
  const tiles: { title: string; part: EditPart; summary: string }[] = [
    ...(hasSystem(content.kind)
      ? [
          {
            title: systemTitle,
            part: panels ? ('system' as const) : ('addArray' as const),
            summary: panels ? `${panels} panels · ${formatNumber(Math.round(kw * 100) / 100)} kW` : '',
          },
        ]
      : []),
    { title: 'Battery', part: 'batteries', summary: names('Battery') },
    { title: 'Adders', part: 'adders', summary: names('Adder') },
    { title: 'Main Service', part: 'mainService', summary: names('Main Service') },
    {
      title: 'Warranties',
      part: 'warranty',
      summary: ['roof', 'workmanship']
        .map(
          (id) =>
            `${id === 'roof' ? 'Roof' : 'Workmanship'} ${content.extendedWarranties[id] ? 'Extended' : 'Standard'}`,
        )
        .join(' · '),
    },
    {
      title: 'Allowances',
      part: 'allowances',
      summary: allowances ? `${content.allowances.length} · ${formatCurrency(allowances)}` : '',
    },
    { title: 'Down Payment + Rebates', part: 'payment', summary: payment.join(' · ') },
    { title: 'Proposal Name', part: 'name', summary: content.proposalName.trim() },
  ]
  return tiles
}

function PartTiles({ saved, editing }: { saved: SavedProposal; editing?: ProposalEditing }) {
  return (
    <Box
      component="ul"
      aria-label="Proposal parts"
      sx={{
        listStyle: 'none',
        m: 0,
        p: 0,
        display: 'grid',
        gap: 1.5,
        // Two to a row at most, like the Figma; one when there isn't room for two.
        gridTemplateColumns: (theme) =>
          `repeat(auto-fill, minmax(max(${layout.proposalTileMinWidth}px, calc((100% - ${theme.spacing(1.5)}) / 2)), 1fr))`,
      }}
    >
      {tilesFor(saved).map((tile) => (
        <Box
          component="li"
          key={tile.title}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            minHeight: size.input + 24,
            px: 2,
            py: 1.5,
            bgcolor: 'background.paper',
            border: 1,
            borderColor: 'divider',
            borderRadius: `${radius.card}px`,
          }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontWeight: 'fontWeightMedium' }}>{tile.title}</Typography>
            <Typography variant="body2" color="textSecondary" noWrap title={tile.summary || undefined}>
              {tile.summary || 'None yet'}
            </Typography>
          </Box>
          {editing && (
            <IconButton
              aria-label={`${tile.summary ? 'Edit' : 'Add'} ${tile.title}`}
              onClick={() => editing.onEdit(tile.part)}
              sx={{
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
                borderRadius: `${radius.control}px`,
                '&:hover': { bgcolor: 'primary.dark' },
              }}
            >
              {tile.summary ? <EditOutlined fontSize="small" /> : <Add fontSize="small" />}
            </IconButton>
          )}
        </Box>
      ))}
    </Box>
  )
}

function SystemSummary({ saved, site }: { saved: SavedProposal; site: Site }) {
  const { equipment, productionKwh, breakdown } = saved
  const kwh = (n: number) => (n ? formatNumber(n) : '--')
  const stats: [string, string, string][] = [
    ['Annual Usage', kwh(site.usageKwh), 'kWh'],
    ['Production', kwh(productionKwh), 'kWh'],
    [
      'Offset',
      site.usageKwh && productionKwh ? String(Math.round((productionKwh / site.usageKwh) * 100)) : '--',
      '%',
    ],
  ]
  const kw = breakdown.arrays.reduce((n, a) => n + a.kw, 0)
  const rows: [string, string, string | null][] = [
    ...(hasSystem(saved.content.kind)
      ? ([
          ['Panels', 'Panel', kw ? `${formatNumber(Math.round(kw * 100) / 100)} kW` : null],
          ['Inverters', 'Inverter', null],
        ] satisfies [string, string, string | null][])
      : []),
    ['Battery', 'Battery', null],
    ['Adders', 'Adder', null],
  ]
  const cell = { py: 1.25, borderBottom: 1, borderColor: 'divider' }
  return (
    <Card component="section" aria-label="System summary" sx={{ p: 1.5, display: 'grid', gap: 1.5 }}>
      <Box
        component="dl"
        aria-label="Usage"
        sx={{ m: 0, display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}
      >
        {stats.map(([term, value, unit]) => (
          <Box
            key={term}
            sx={{
              border: 1,
              borderColor: 'divider',
              borderRadius: `${radius.control}px`,
              px: 1.5,
              py: 1,
              minWidth: 0,
            }}
          >
            <Box component="dt" sx={{ ...textStyle.tiny, color: 'text.secondary' }}>
              {term}
            </Box>
            <Box component="dd" sx={{ m: 0, display: 'flex', alignItems: 'baseline', gap: 0.5 }}>
              <Box component="span" sx={{ typography: 'h3' }}>
                {value}
              </Box>
              <Box component="span" sx={{ ...textStyle.tiny, color: 'text.secondary' }}>
                {unit}
              </Box>
            </Box>
          </Box>
        ))}
      </Box>
      <Box
        component="dl"
        aria-label="Equipment"
        sx={{
          m: 0,
          display: 'grid',
          columnGap: 2,
          gridTemplateColumns: 'max-content minmax(0, 1fr) auto',
          // No line under the last row.
          '& > div:last-of-type > *': { borderBottom: 0 },
        }}
      >
        {rows.map(([term, part, extra]) => {
          const items = equipment.filter((e) => e.part === part)
          return (
            <Box key={term} sx={{ display: 'contents' }}>
              <Box component="dt" sx={{ ...cell, color: 'secondary.main', fontWeight: 'fontWeightMedium' }}>
                {term}
              </Box>
              <Box component="dd" sx={{ ...cell, m: 0, minWidth: 0 }}>
                {items.length ? items.map((e) => <div key={e.name}>{e.name}</div>) : '--'}
              </Box>
              <Box
                component="dd"
                sx={{ ...cell, m: 0, textAlign: 'right', color: 'text.secondary', whiteSpace: 'nowrap' }}
              >
                {items.map((e) => (
                  <div key={e.name}>Qty {e.qty}</div>
                ))}
                {extra && <div>{extra}</div>}
              </Box>
            </Box>
          )
        })}
      </Box>
    </Card>
  )
}

function CostBar({
  saved,
  hideCosts,
  onHideCosts,
  commissionShown,
  onShowCommission,
  onEditCommission,
}: {
  saved: SavedProposal
  hideCosts: boolean
  onHideCosts: (hide: boolean) => void
  commissionShown: boolean
  onShowCommission: (shown: boolean) => void
  onEditCommission?: () => void
}) {
  const { content, breakdown } = saved
  const money = (n: number | null) => (hideCosts ? 'Hidden' : formatCurrency(n))
  const allowances = content.allowances.reduce((n, a) => n + a.amount, 0)
  const figure = (label: string, value: string) => (
    <Box sx={{ minWidth: 0 }}>
      <Box component="dt" sx={{ ...textStyle.tiny, color: 'text.secondary' }}>
        {label}
      </Box>
      <Box component="dd" sx={{ m: 0, typography: 'h3' }}>
        {value}
      </Box>
    </Box>
  )
  const commission = commissionShown && !hideCosts
  return (
    <Card
      component="section"
      aria-label="Cost"
      sx={{ p: 1.5, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}
    >
      <Box component="dl" sx={{ m: 0, display: 'flex', flexWrap: 'wrap', gap: 3, flex: '1 1 auto' }}>
        {figure('System PPW', money(breakdown.systemPpw))}
        {figure('Allowances', money(allowances))}
      </Box>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          px: 1.5,
          py: 1,
          bgcolor: 'action.selected',
          borderRadius: `${radius.control}px`,
        }}
      >
        <Box component="dl" aria-label="Commission" sx={{ m: 0, display: 'flex', gap: 1.5 }}>
          {figure('COS per watt', commission ? money(content.commissionPerWatt) : '••••')}
          {figure('COS amount', commission ? money(breakdown.commission) : '••••')}
        </Box>
        <IconButton
          size="small"
          aria-label={commissionShown ? 'Hide Commission' : 'Show Commission'}
          aria-pressed={commissionShown}
          disabled={hideCosts}
          onClick={() => onShowCommission(!commissionShown)}
        >
          {commissionShown ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
        </IconButton>
        {onEditCommission && (
          <IconButton size="small" aria-label="Edit Commission" onClick={onEditCommission}>
            <EditOutlined fontSize="small" />
          </IconButton>
        )}
      </Box>
      <Button size="small" onClick={() => onHideCosts(!hideCosts)}>
        {hideCosts ? 'Show Cost' : 'Hide Cost'}
      </Button>
    </Card>
  )
}
