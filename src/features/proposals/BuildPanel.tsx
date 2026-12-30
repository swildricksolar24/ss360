import type { SvgIconComponent } from '@mui/icons-material'
import CheckIcon from '@mui/icons-material/Check'
import DownloadIcon from '@mui/icons-material/FileDownloadOutlined'
import UploadIcon from '@mui/icons-material/FileUploadOutlined'
import OpenInFull from '@mui/icons-material/OpenInFull'
import PlaceOutlined from '@mui/icons-material/PlaceOutlined'
import OpenInNew from '@mui/icons-material/OpenInNew'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Link from '@mui/material/Link'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { useState, type ReactNode } from 'react'
import { LargePicture, StatusChip, useNotYetBuilt } from '../../components/data'
import { formatNumber } from '../../lib/format'
import { designStudioUrl } from '../../lib/paths'
import { navIconButtonSx } from '../../layout/navItemSx'
import { SidePanel } from '../../layout/SidePanel'
import { textStyle } from '../../theme'
import { goToSection } from '../accounts/useSectionOnScreen'
import { DesignDrawing } from './DesignDrawing'
import { itemLists, listTitles } from './newProposal'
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
  /** Off once the proposal is settled: its design can still be seen and downloaded. */
  canChange?: boolean
  /** Left out when plans can't be generated any more. */
  generate?: {
    onGenerate: () => void
    busy: boolean
    /** Why it's off. */
    disabledReason?: string
    /** What else it does, e.g. that it saves first. */
    note?: string
  }
}

/**
 * A proposal's right side panel: Design Studio, then the entire build as it stands, then Generate Plans.
 * It stays in view while the proposal scrolls. Each part's name goes to that part of the page.
 */
export function BuildPanel({
  build,
  designStatus,
  onDesignRequest,
  canChange = true,
  generate,
}: BuildPanelProps) {
  const [open, toggle] = useOpen()
  const { usageKwh, productionKwh, arrays } = build
  const offset = usageKwh && productionKwh ? `${Math.round((productionKwh / usageKwh) * 100)}%` : '--'
  const figures: [string, string][] = [
    ['System size', build.kw ? `${formatNumber(build.kw)} kW` : '--'],
    ['Offset', offset],
    ['Production', productionKwh ? `${formatNumber(productionKwh)} kWh` : '--'],
    ['Usage', usageKwh ? `${formatNumber(usageKwh)} kWh` : '--'],
  ]
  const [expanded, setExpanded] = useState(false)
  const { show, notice } = useNotYetBuilt()
  const panels = arrays.map((a) => a.qty)
  const tools: [label: string, Icon: SvgIconComponent, onClick: () => void][] = [
    ['Expand Design', OpenInFull, () => setExpanded(true)],
    ...(canChange
      ? ([
          ['Set Location', PlaceOutlined, () => show('Set Location')],
          ['Upload Design', UploadIcon, () => show('Upload Design')],
        ] satisfies [string, SvgIconComponent, () => void][])
      : []),
    ['Download Design', DownloadIcon, () => show('Download Design')],
  ]
  const studio = { href: designStudioUrl, target: '_blank', rel: 'noopener' }

  return (
    <SidePanel
      title="Your Build"
      open={open}
      onToggle={toggle}
      rail={
        <>
          <Tooltip title="Open Design Studio (new tab)" placement="left">
            <IconButton aria-label="Open Design Studio (opens in a new tab)" {...studio} sx={navIconButtonSx}>
              <OpenInNew fontSize="small" />
            </IconButton>
          </Tooltip>
          {generate && !generate.disabledReason && (
            <Tooltip title="Generate Plans" placement="left">
              <IconButton
                aria-label="Generate Plans"
                disabled={generate.busy}
                onClick={generate.onGenerate}
                sx={navIconButtonSx}
              >
                <CheckIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </>
      }
      footer={
        generate && (
          <Box sx={{ display: 'grid', gap: 1 }}>
            <Button
              variant="contained"
              fullWidth
              startIcon={<CheckIcon />}
              disabled={Boolean(generate.disabledReason)}
              loading={generate.busy}
              onClick={generate.onGenerate}
            >
              Generate Plans
            </Button>
            {(generate.disabledReason ?? generate.note) && (
              <Typography variant="caption" color="textSecondary" sx={{ textAlign: 'center' }}>
                {generate.disabledReason ?? generate.note}
              </Typography>
            )}
          </Box>
        )
      }
    >
      <Box
        component="section"
        aria-label="Design Studio"
        sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 1.5 }}
      >
        <Box sx={{ position: 'relative', display: 'flex' }}>
          <DesignDrawing arrays={panels} />
          {designStatus && (
            <Box sx={{ position: 'absolute', top: 8, left: 8, display: 'flex' }}>
              <StatusChip label={designStatus} />
            </Box>
          )}
        </Box>
        <Box
          sx={{
            display: 'flex',
            gap: 1,
            flexWrap: 'wrap',
            '& .MuiButton-root': { flex: '1 0 auto', minWidth: 0, px: 0.75, whiteSpace: 'nowrap' },
            '& .MuiButton-endIcon': { ml: 0.5 },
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
        <Box role="group" aria-label="Design image" sx={{ display: 'flex', justifyContent: 'space-around' }}>
          {tools.map(([label, Icon, onClick]) => (
            <Tooltip key={label} title={label}>
              <IconButton aria-label={label} onClick={onClick} sx={navIconButtonSx}>
                <Icon fontSize="small" />
              </IconButton>
            </Tooltip>
          ))}
        </Box>
        <LargePicture open={expanded} title="Design" onClose={() => setExpanded(false)}>
          <DesignDrawing arrays={panels} large />
        </LargePicture>
        {notice}
      </Box>

      <Box
        component="dl"
        aria-label="Proposal summary"
        sx={{ m: 0, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1.5 }}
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

      <Part id="system" title="System">
        {build.panels && <Line name={build.panels.name} qty={build.panels.qty} />}
        {build.inverter && <Line name={build.inverter} qty={1} />}
        {arrays.map((a) => (
          <Box
            key={a.number}
            component="li"
            sx={{ ...textStyle.tiny, color: 'text.secondary', overflowWrap: 'anywhere' }}
          >
            Array {a.number}: {a.qty} panels{a.installType && `, ${a.installType}`}, {a.azimuth}° azimuth,{' '}
            {a.pitch}° pitch
          </Box>
        ))}
      </Part>
      {itemLists.map((list) => (
        <Part key={list} id={list} title={listTitles[list]}>
          {build.items[list].map((item) => (
            <Line key={item.name} {...item} />
          ))}
        </Part>
      ))}
    </SidePanel>
  )
}

function Part({ id, title, children }: { id: ProposalSectionId; title: string; children: ReactNode }) {
  const empty = [children].flat(3).filter(Boolean).length === 0
  return (
    <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 1.5, display: 'grid', gap: 0.75 }}>
      <Link
        href={`#${proposalAnchor(id)}`}
        onClick={(event) => {
          event.preventDefault()
          goToSection(proposalAnchor(id))
        }}
        color="textPrimary"
        underline="hover"
        sx={{ ...textStyle.label, justifySelf: 'start' }}
      >
        {title}
      </Link>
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

function Line({ name, qty }: { name: string; qty: number }) {
  return (
    <Box
      component="li"
      sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5, typography: 'body2' }}
    >
      <Box component="span" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
        {name}
      </Box>
      <Box component="span" sx={{ flexShrink: 0, fontWeight: 600 }}>
        × {qty}
      </Box>
    </Box>
  )
}
