import AttachMoney from '@mui/icons-material/AttachMoney'
import CheckIcon from '@mui/icons-material/Check'
import OpenInNew from '@mui/icons-material/OpenInNew'
import SendOutlined from '@mui/icons-material/SendOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Link from '@mui/material/Link'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { useState, type ReactNode } from 'react'
import { StatusChip } from '../../components/data'
import { formatCurrency, formatNumber } from '../../lib/format'
import { designStudioUrl } from '../../lib/paths'
import { navIconButtonSx } from '../../layout/navItemSx'
import { SidePanel } from '../../layout/SidePanel'
import { textStyle } from '../../theme'
import { goToSection } from '../accounts/useSectionOnScreen'
import { callToActionSx } from './callToAction'
import { DesignDrawing } from './DesignDrawing'
import type { Design } from './designPicture'
import { DesignTools, type DesignToolsProps } from './DesignTools'
import { GeneratePlansButton, type GenerateState } from './GeneratePlansButton'
import { itemLists, listTitles, systemTitle } from './newProposal'
import type { ProposalBuild } from './proposalBuild'
import { proposalAnchor, type ProposalSectionId } from './proposalMenu'

const key = 'ss360.buildPanel'

/**
 * Open unless folded before (kept in this browser). Where there isn't room for it beside the page, it
 * always starts folded.
 */
function useOpen() {
  const [open, setOpen] = useState(() => {
    if (window.matchMedia?.('(max-width: 1099px)').matches) return false
    try {
      return localStorage.getItem(key) !== 'folded'
    } catch {
      // Storage can be blocked. The panel still works, it just isn't kept.
      return true
    }
  })
  const toggle = () => {
    setOpen(!open)
    try {
      localStorage.setItem(key, open ? 'folded' : 'open')
    } catch {
      // See above.
    }
  }
  return [open, toggle] as const
}

export interface BuildPanelProps {
  build: ProposalBuild
  /** e.g. "Completed". Left out before the proposal is saved, when there is no design yet. */
  designStatus?: string
  /** Asks the design team for a design. Left out for people who can't. */
  onDesignRequest?: () => void
  /** The uploaded picture and the place on the map, if there are any. The panels are in the build. */
  design?: Omit<Design, 'arrays'>
  /** Goes in the downloaded design's name. */
  fileName: string
  /** Left out once the proposal is settled. */
  designChanges?: DesignToolsProps['changes']
  /** Whether to show what the parts cost. */
  costsShown: boolean
  /** Opens the commission, which also shows or hides the costs. */
  onCommission: () => void
  /** Left out when plans can't be generated any more. */
  generate?: {
    onGenerate: () => void
    busy: boolean
    state: GenerateState
    /** What is missing, or what else it does, e.g. that it saves first. */
    note?: string
  }
  /** Once a plan is accepted, until the order is with the office. In the same place as Generate Plans. */
  submit?: { label: 'Submit Order' | 'Submit Again'; onSubmit: () => void }
}

/**
 * A proposal's right side panel: Design Studio, then the entire build as it stands, then the step to
 * take now: Generate Plans, and after a plan is accepted, Submit Order.
 * It stays in view while the proposal scrolls. Each part's name goes to that part of the page.
 */
export function BuildPanel({
  build,
  designStatus,
  onDesignRequest,
  design,
  fileName,
  designChanges,
  costsShown,
  onCommission,
  generate,
  submit,
}: BuildPanelProps) {
  const [open, toggle] = useOpen()
  const { usageKwh, productionKwh, arrays } = build
  const figures: [string, string][] = [
    ['Usage (kWh)', usageKwh ? formatNumber(usageKwh) : '--'],
    ['Production (kWh)', productionKwh ? formatNumber(productionKwh) : '--'],
    [
      'Offset (%)',
      usageKwh && productionKwh ? formatNumber(Math.round((productionKwh / usageKwh) * 100)) : '--',
    ],
  ]
  const shown: Design = { ...design, arrays }
  const cost = (part: keyof ProposalBuild['costs']) => (costsShown ? build.costs[part] : undefined)
  const commissionButton = (
    // It says nothing about the amount: the customer may be looking on.
    <Tooltip title="Commission" placement="left">
      <IconButton aria-label="Commission" onClick={onCommission} sx={navIconButtonSx}>
        <AttachMoney fontSize="small" />
      </IconButton>
    </Tooltip>
  )
  const studio = { href: designStudioUrl, target: '_blank', rel: 'noopener' }

  return (
    <SidePanel
      title="Your Build"
      open={open}
      onToggle={toggle}
      action={commissionButton}
      rail={
        <>
          {commissionButton}
          <Tooltip title="Open Design Studio (new tab)" placement="left">
            <IconButton aria-label="Open Design Studio (opens in a new tab)" {...studio} sx={navIconButtonSx}>
              <OpenInNew fontSize="small" />
            </IconButton>
          </Tooltip>
          {generate && generate.state !== 'off' && (
            <Tooltip title="Generate Plans" placement="left">
              <IconButton
                aria-label="Generate Plans"
                disabled={generate.busy}
                onClick={generate.onGenerate}
                sx={[navIconButtonSx, generate.state === 'ready' && callToActionSx]}
              >
                <CheckIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
          {submit && (
            <Tooltip title={submit.label} placement="left">
              <IconButton
                aria-label={submit.label}
                onClick={submit.onSubmit}
                sx={[navIconButtonSx, callToActionSx]}
              >
                <SendOutlined fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </>
      }
      footer={
        submit ? (
          <Button
            variant="contained"
            fullWidth
            startIcon={<SendOutlined />}
            onClick={submit.onSubmit}
            sx={callToActionSx}
          >
            {submit.label}
          </Button>
        ) : (
          generate && (
            <Box sx={{ display: 'grid', gap: 1 }}>
              <GeneratePlansButton
                state={generate.state}
                busy={generate.busy}
                onClick={generate.onGenerate}
                fullWidth
              />
              {generate.note && (
                <Typography variant="caption" color="textSecondary" sx={{ textAlign: 'center' }}>
                  {generate.note}
                </Typography>
              )}
            </Box>
          )
        )
      }
    >
      <Box
        component="section"
        aria-label="Design Studio"
        sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 1.5 }}
      >
        <Box
          sx={{
            display: 'flex',
            gap: 0.75,
            flexWrap: 'wrap',
            '& .MuiButton-root': { flex: '1 0 auto', minWidth: 0, px: 0.5, whiteSpace: 'nowrap' },
            '& .MuiButton-endIcon': { ml: 0.25 },
          }}
        >
          <Button
            size="small"
            variant="contained"
            {...studio}
            endIcon={<OpenInNew titleAccess="(opens in a new tab)" />}
          >
            Design Studio
          </Button>
          {onDesignRequest && (
            <Button size="small" variant="outlined" onClick={onDesignRequest}>
              Design Request
            </Button>
          )}
        </Box>
        <Box sx={{ position: 'relative', display: 'flex' }}>
          <DesignDrawing design={shown} />
          {designStatus && (
            <Box sx={{ position: 'absolute', top: 8, left: 8, display: 'flex' }}>
              <StatusChip label={designStatus} />
            </Box>
          )}
        </Box>
        <DesignTools design={shown} fileName={fileName} changes={designChanges} />
        {shown.location && (
          <Typography variant="caption" color="textSecondary" sx={{ overflowWrap: 'anywhere' }}>
            Location: {shown.location.address}
          </Typography>
        )}
      </Box>

      <Box
        component="dl"
        aria-label="Proposal summary"
        sx={{ m: 0, display: 'flex', justifyContent: 'space-between', gap: 0.75, whiteSpace: 'nowrap' }}
      >
        {figures.map(([label, value]) => (
          <div key={label}>
            <Box component="dt" sx={{ ...textStyle.tiny, color: 'text.secondary' }}>
              {label}
            </Box>
            <Box component="dd" sx={{ m: 0, ...textStyle.label }}>
              {value}
            </Box>
          </div>
        ))}
      </Box>

      {build.hasSystem && (
        <Part id="system" title={systemTitle} cost={cost('system')}>
          {build.panels && <Line name={build.panels.name} qty={build.panels.qty} />}
          {build.inverter && <Line name={build.inverter} qty={1} />}
          {build.kw > 0 && <Line name="System Size" end={`${formatNumber(build.kw)} kW`} />}
        </Part>
      )}
      {itemLists.map((list) => (
        <Part key={list} id={list} title={listTitles[list]} cost={cost(list)}>
          {build.items[list].map((item) => (
            <Line key={item.name} {...item} />
          ))}
        </Part>
      ))}
      {build.warranties.length > 0 && (
        <Part id="warranty" title="Extended Warranty" cost={cost('warranty')}>
          {build.warranties.map((w, i) => (
            <Line key={i} name={w.name} end={`${w.years} years`} />
          ))}
        </Part>
      )}
    </SidePanel>
  )
}

function Part(props: {
  id: ProposalSectionId
  title: string
  /** Left out while costs are hidden. */
  cost?: number
  children: ReactNode
}) {
  const { id, title, cost, children } = props
  const empty = [children].flat(3).filter(Boolean).length === 0
  return (
    <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 1.5, display: 'grid', gap: 0.75 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 1.5 }}>
        <Link
          href={`#${proposalAnchor(id)}`}
          onClick={(event) => {
            event.preventDefault()
            goToSection(proposalAnchor(id))
          }}
          color="textPrimary"
          underline="hover"
          sx={textStyle.label}
        >
          {title}
        </Link>
        {!empty && cost !== undefined && (
          <Box component="span" sx={textStyle.small}>
            {formatCurrency(cost)}
          </Box>
        )}
      </Box>
      {empty ? (
        <Typography variant="body2" color="textSecondary">
          None added
        </Typography>
      ) : (
        <Box
          component="ul"
          aria-label={`${title} in this build`}
          sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 0.75 }}
        >
          {children}
        </Box>
      )}
    </Box>
  )
}

function Line({ name, ...props }: { name: string } & ({ qty: number } | { end: string })) {
  return (
    <Box
      component="li"
      sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5, typography: 'body2' }}
    >
      <Box component="span" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
        {name}
      </Box>
      <Box component="span" sx={{ flexShrink: 0, fontWeight: 600 }}>
        {'end' in props ? props.end : `× ${props.qty}`}
      </Box>
    </Box>
  )
}
