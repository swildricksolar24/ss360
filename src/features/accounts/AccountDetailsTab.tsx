import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router'
import type { AccountDetail, Site } from '../../api/types'
import { StatusChip } from '../../components/data'
import { newProposalPath, projectDetailsPath, proposalPath } from '../../lib/paths'
import { radius, textStyle } from '../../theme'
import { AccountSection, Facts } from './AccountSection'
import { accountStages, nextStep, type StageState } from './accountStatus'

/** Round 12 progress bar colors. */
const stageColor: Record<StageState, { bar: string; text: string }> = {
  done: { bar: 'secondary.main', text: 'text.primary' },
  now: { bar: 'st.accentLine', text: 'text.primary' },
  need: { bar: 'warning.main', text: 'warning.main' },
  todo: { bar: 'divider', text: 'text.secondary' },
}

export interface AccountDetailsTabProps {
  /** The account with only the site on screen. */
  detail: AccountDetail
  /** Which site this is about, for accounts with several. */
  siteLabel?: string
  onAddSite: () => void
  /** The cards with everything on file for a site. */
  projectDetails: (site: Site) => ReactNode
}

/** The account's first tab: the one next step and how far along it is, then the site and what is on file for it. */
export function AccountDetailsTab({ detail, siteLabel, onAddSite, projectDetails }: AccountDetailsTabProps) {
  const { account, sites } = detail
  const site = sites.at(0)
  const navigate = useNavigate()
  const next = nextStep(detail)
  const stages = accountStages(detail)
  return (
    <>
      <AccountSection title="Where it stands" aside={siteLabel}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px 16px',
            px: 2,
            py: 1.75,
            borderRadius: `${radius.card}px`,
            border: 1,
            borderColor: next.tone === 'need' ? 'st.warnLine' : 'divider',
            bgcolor: 'background.paper',
          }}
        >
          <Box sx={{ flex: '1 1 320px', display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            <Box>
              <StatusChip
                label={next.kind}
                tone={next.tone === 'need' ? 'warning' : next.tone === 'done' ? 'success' : 'info'}
              />
            </Box>
            <Typography variant="h3">{next.title}</Typography>
            <Typography variant="body2" sx={{ color: 'st.soft' }}>
              {next.text}
            </Typography>
          </Box>
          {next.action?.proposal && (
            <Button
              component={RouterLink}
              to={proposalPath(next.action.proposal)}
              variant={next.tone === 'need' ? 'contained' : 'outlined'}
            >
              {next.action.label}
            </Button>
          )}
          {next.action?.form && (
            <Button
              variant="contained"
              onClick={() =>
                sites.length
                  ? void navigate(newProposalPath(account.accountNumber, sites[0].siteNumber))
                  : onAddSite()
              }
            >
              {next.action.label}
            </Button>
          )}
        </Box>
        <Box
          component="ol"
          aria-label="Progress"
          sx={{
            listStyle: 'none',
            m: 0,
            p: 0,
            pt: 1,
            display: 'grid',
            gap: 1,
            gridTemplateColumns: 'repeat(7, minmax(84px, 1fr))',
            overflowX: 'auto',
          }}
        >
          {stages.map((g) => (
            <Box component="li" key={g.label} sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
              <Box
                component="span"
                sx={{ height: 6, borderRadius: `${radius.pill}px`, bgcolor: stageColor[g.state].bar }}
              />
              <Box
                component="span"
                sx={{ ...textStyle.tiny, fontWeight: 600, color: stageColor[g.state].text }}
              >
                {g.label}
              </Box>
              <Box
                component="span"
                sx={{ fontSize: textStyle.chip.fontSize, lineHeight: 1.3, color: 'text.secondary' }}
              >
                {g.sub}
              </Box>
            </Box>
          ))}
        </Box>
      </AccountSection>

      {site ? (
        <>
          <AccountSection
            title="Site"
            aside={siteLabel}
            action={
              <Button
                size="small"
                variant="outlined"
                component={RouterLink}
                to={projectDetailsPath(account.accountNumber, site.siteNumber)}
              >
                Edit details
              </Button>
            }
          >
            <Facts
              items={[
                ['Site #', site.siteNumber],
                ['Type', site.type],
                ...(site.companyName ? [['Company', site.companyName] as [string, string]] : []),
                ['Status', <StatusChip key="status" label={site.siteStatus} />],
                ['Rep', site.accountRep],
              ]}
            />
          </AccountSection>
          {projectDetails(site)}
        </>
      ) : (
        <AccountSection title="Site">
          <Typography color="textSecondary">No sites yet.</Typography>
        </AccountSection>
      )}
    </>
  )
}
