import DownloadIcon from '@mui/icons-material/FileDownloadOutlined'
import OpenInNew from '@mui/icons-material/OpenInNew'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router'
import type { Account, SavedProposal, Site } from '../../api/types'
import { StatusChip } from '../../components/data'
import { FormSection } from '../../components/form'
import { formatDate, formatNumber } from '../../lib/format'
import { accountPath, designStudioUrl } from '../../lib/paths'
import { layout, radius, size, textStyle } from '../../theme'
import { EditButton } from './EditButton'

export interface ProposalOverviewProps {
  saved: SavedProposal
  account: Account
  site: Site
  onDownloadDesign: () => void
  /** Left out when the proposal can't change. */
  onEditName?: () => void
}

/** The live portal's top row: who it is for, what the system makes and is made of, and its design. */
export function ProposalOverview({
  saved,
  account,
  site,
  onDownloadDesign,
  onEditName,
}: ProposalOverviewProps) {
  const { proposal, equipment, productionKwh } = saved
  const kwh = (n: number) => (n ? formatNumber(n) : '--')
  const figures: [string, string][] = [
    ['Usage (kWh)', kwh(site.usageKwh)],
    ['Production (kWh)', kwh(productionKwh)],
    [
      'Offset (%)',
      site.usageKwh && productionKwh ? String(Math.round((productionKwh / site.usageKwh) * 100)) : '--',
    ],
  ]
  const named = (part: string) =>
    equipment
      .filter((e) => e.part === part)
      .map((e) => `${e.name} (${e.qty})`)
      .join(', ') || '--'

  return (
    <Box
      sx={{
        display: 'grid',
        gap: { xs: 2, lg: 3 },
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr)',
          [`@${layout.proposalTwoColumns}`]: 'repeat(2, minmax(0, 1fr))',
          // Account Info has the longest lines.
          [`@${layout.proposalThreeColumns}`]: 'minmax(0, 5fr) minmax(0, 4fr) minmax(0, 4fr)',
        },
        '& > section': { p: 2.5 },
        // The design takes a whole row when there are two.
        '& > :last-child': {
          gridColumn: {
            [`@${layout.proposalTwoColumns}`]: '1 / -1',
            [`@${layout.proposalThreeColumns}`]: 'auto',
          },
        },
      }}
    >
      <FormSection
        title="Account Info"
        action={onEditName && <EditButton label="Edit Proposal Name" onClick={onEditName} />}
      >
        <Facts
          label="Account Info"
          facts={[
            ['Name', `${account.name} (Primary)`],
            [
              'Phone',
              <Box key="phone" component="span" sx={{ whiteSpace: 'nowrap' }}>
                {account.phone || '--'}
              </Box>,
            ],
            ['Email', account.email || '--'],
            ['Address', site.address],
            ['Utility', site.utility || '--'],
            [
              'Site #',
              <Link
                key="site"
                component={RouterLink}
                to={accountPath(account.accountNumber, 'details', site.siteNumber)}
              >
                {site.siteNumber}
              </Link>,
            ],
            ['Status', proposal.status],
            ['Proposal Name', proposal.proposalName],
            ['Updated', formatDate(proposal.lastModified)],
          ]}
        />
      </FormSection>

      <FormSection title="Usage and Equipment">
        <Box
          component="dl"
          aria-label="Usage"
          sx={{ m: 0, display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(3, auto)' }}
        >
          {figures.map(([term, value]) => (
            <div key={term}>
              <Box component="dt" sx={{ ...textStyle.tiny, color: 'text.secondary' }}>
                {term}
              </Box>
              <Box component="dd" sx={{ m: 0, typography: 'h3', fontVariantNumeric: 'tabular-nums' }}>
                {value}
              </Box>
            </div>
          ))}
        </Box>
        <Facts
          label="Equipment"
          facts={[
            ['Panel', named('Panel')],
            ['Inverter', named('Inverter')],
            ['Battery', named('Battery')],
            ['Adders', named('Adder')],
          ]}
        />
      </FormSection>

      <FormSection title="Design">
        <DesignDrawing arrays={saved.breakdown.arrays.map((a) => a.qty)} />
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
          <StatusChip label={proposal.designStatus} />
          <Button
            size="small"
            variant="contained"
            href={designStudioUrl}
            target="_blank"
            rel="noopener"
            endIcon={<OpenInNew titleAccess="(opens in a new tab)" />}
            sx={{ ml: 'auto' }}
          >
            Design
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<DownloadIcon />}
            aria-label="Download the design"
            onClick={onDownloadDesign}
          >
            Download
          </Button>
        </Box>
      </FormSection>
    </Box>
  )
}

/** Labels on the left, their values beside them. */
function Facts({ label, facts }: { label: string; facts: [term: string, value: ReactNode][] }) {
  return (
    <Box
      component="dl"
      aria-label={label}
      sx={{
        m: 0,
        display: 'grid',
        gridTemplateColumns: 'auto minmax(0, 1fr)',
        columnGap: 2,
        rowGap: 1,
        typography: 'body2',
        '& dt': { color: 'text.secondary' },
        '& dd': { m: 0, fontWeight: 600, overflowWrap: 'anywhere' },
      }}
    >
      {facts.map(([term, value]) => (
        <Box key={term} sx={{ display: 'contents' }}>
          <dt>{term}</dt>
          <dd>{value}</dd>
        </Box>
      ))}
    </Box>
  )
}

/** Stands in for the design's picture: every panel, one block for each array. */
function DesignDrawing({ arrays }: { arrays: number[] }) {
  const empty = arrays.length === 0
  return (
    <Box
      role={empty ? undefined : 'img'}
      aria-label={
        empty
          ? undefined
          : `Panel layout: ${arrays.map((qty, i) => `array ${i + 1}, ${qty} panels`).join('; ')}`
      }
      sx={{
        flex: 1,
        minHeight: layout.chatPictureHeight,
        p: 2,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2.5,
        bgcolor: 'st.selected',
        borderRadius: `${radius.control}px`,
      }}
    >
      {empty && <Typography color="textSecondary">No panels to show.</Typography>}
      {arrays.map((qty, i) => (
        <Box
          key={i}
          sx={{
            display: 'grid',
            gap: 0.25,
            // Up to three rows deep, as on a roof.
            gridTemplateColumns: `repeat(${Math.ceil(qty / Math.min(3, Math.ceil(qty / 4)))}, ${size.solarPanel}px)`,
          }}
        >
          {Array.from({ length: qty }, (_, panel) => (
            <Box key={panel} sx={{ aspectRatio: '3 / 5', bgcolor: 'secondary.main' }} />
          ))}
        </Box>
      ))}
    </Box>
  )
}
