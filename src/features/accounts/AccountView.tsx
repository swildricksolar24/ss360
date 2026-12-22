import Add from '@mui/icons-material/Add'
import ArrowBack from '@mui/icons-material/ArrowBack'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Snackbar from '@mui/material/Snackbar'
import type { Theme } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router'
import type { FindUtilities } from '../../api/sites'
import type {
  AccountDetail,
  DocumentStatus,
  NewDesignRequest,
  NewSite,
  NewSurveyRequest,
  Proposal,
  Site,
} from '../../api/types'
import { RowList, ListRow, SectionTitle, StatusChip, useNotYetBuilt } from '../../components/data'
import { visuallyHiddenSx } from '../../components/form/fieldLayout'
import { formatDate, formatDateTime, formatNumber } from '../../lib/format'
import { accountPath, newProposalPath, proposalPath, projectDetailsPath } from '../../lib/paths'
import { layout, radius, textStyle } from '../../theme'
import { DesignRequestDialog } from '../requests/DesignRequestDialog'
import { SurveyRequestDialog } from '../requests/SurveyRequestDialog'
import { AddSiteDialog } from '../sites/AddSiteDialog'
import { siteDetail, siteNeedsYou } from './accountSites'
import { accountStages, mainProposal, nextStep, type StageState } from './accountStatus'
import { accountSections, type AccountSection } from './accountTabs'
import { SitePicker } from './SitePicker'

/** Request forms still to be rebuilt. */
const comingRequests = ['STF Credit Check']

/** Round 12 progress bar colors. */
const stageColor: Record<StageState, { bar: string; text: string }> = {
  done: { bar: 'secondary.main', text: 'text.primary' },
  now: { bar: 'st.accentLine', text: 'text.primary' },
  need: { bar: 'warning.main', text: 'warning.main' },
  todo: { bar: 'divider', text: 'text.secondary' },
}

const docTone = (s: DocumentStatus) => (s === 'Not Sent' ? 'warning' : s === 'Signed' ? 'success' : 'info')

const reduceMotion = () =>
  typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

const muted = (text: ReactNode) => (
  <Box component="span" sx={{ color: 'text.secondary' }}>
    {text}
  </Box>
)

/** The page's white cards: the section menu, the contact details, and one for each section. */
const card = {
  bgcolor: 'background.paper',
  border: 1,
  borderColor: 'divider',
  borderRadius: `${radius.card}px`,
}
const cardPadding = { xs: 2, sm: 3 }

const menuLabel = { ...textStyle.tiny, color: 'text.secondary', px: 1.5, mt: 2, mb: 0.5 }

/** Label above value, in a grid. */
function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <Box
      component="dl"
      sx={{
        m: 0,
        py: 1.75,
        display: 'grid',
        gap: 2,
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' },
      }}
    >
      {items.map(([label, value]) => (
        <Box key={label} sx={{ minWidth: 0 }}>
          <Box component="dt" sx={{ ...textStyle.tiny, color: 'text.secondary' }}>
            {label}
          </Box>
          <Box component="dd" sx={{ m: 0, mt: 0.25, overflowWrap: 'anywhere' }}>
            {value}
          </Box>
        </Box>
      ))}
    </Box>
  )
}

/** One section of the long page. Its id is what the section menu scrolls to. */
function Section(props: {
  id: AccountSection
  title: string
  aside?: ReactNode
  help?: ReactNode
  children: ReactNode
}) {
  return (
    <Box
      component="section"
      id={`sec-${props.id}`}
      aria-labelledby={`sec-${props.id}-title`}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 1.25,
        ...card,
        p: cardPadding,
        // Lands level with the menu card, or just under the sticky links on small screens.
        scrollMarginTop: { xs: 74, lg: 24 },
      }}
    >
      <SectionTitle id={`sec-${props.id}-title`} title={props.title} aside={props.aside} help={props.help} />
      {props.children}
    </Box>
  )
}

export interface AccountViewProps {
  detail: AccountDetail
  /** The section the address points to; the page scrolls there. */
  section: AccountSection
  /** The site on screen, for accounts with more than one. */
  siteNumber: string
  /** Sends a design request for one of the sites. */
  onDesignRequest: (request: NewDesignRequest) => Promise<void>
  /** Asks for a survey of one of the sites. */
  onSurveyRequest: (request: NewSurveyRequest) => Promise<void>
  findUtilities: FindUtilities
  /** Adds a site to the account and returns it. */
  onAddSite: (site: NewSite) => Promise<Site>
}

/**
 * One account as Round 12's single long page: a section menu on the left, then where the account
 * stands, its proposals, orders, site, files and notes, activity, and people. Each section has its
 * own address (/accounts/:account/:section), so a link lands on it. An
 * account with several sites shows one at a time; the site boxes switch between them.
 */
export function AccountView({
  detail: whole,
  section,
  siteNumber,
  onDesignRequest,
  onSurveyRequest,
  findUtilities,
  onAddSite,
}: AccountViewProps) {
  const detail = siteDetail(whole, siteNumber)
  const { account, sites } = detail
  const several = whole.sites.length > 1
  const siteAddress = sites[0]?.address.split(',')[0]
  const wide = useMediaQuery((theme: Theme) => theme.breakpoints.up('lg'), { noSsr: true })
  const { show, notice } = useNotYetBuilt()
  const [requesting, setRequesting] = useState<'design' | 'survey' | 'site' | null>(null)
  const navigate = useNavigate()
  const location = useLocation()
  // A page that was just left can hand over a message, e.g. "Project details saved."
  const handedOver = (location.state as { notice?: string } | null)?.notice
  const [done, setDone] = useState<string | null>(handedOver ?? null)
  // The section being read. It starts at the one the address names and follows the scroll.
  const [spied, setSpied] = useState<{ from: AccountSection; id: AccountSection } | null>(null)
  const spy = spied?.from === section ? spied.id : section
  const [allActivity, setAllActivity] = useState(false)
  const top = useRef<HTMLDivElement>(null)
  const landed = useRef(false)
  const pathTo = (id: AccountSection, site = siteNumber) =>
    accountPath(account.accountNumber, id, several ? site : undefined)

  const next = nextStep(detail)
  const stages = accountStages(detail)
  const main = mainProposal(detail)
  const proposals = [...detail.proposals].sort((a, b) => b.lastModified.localeCompare(a.lastModified))
  const notes = [...detail.notes].sort((a, b) => b.modifiedOn.localeCompare(a.modifiedOn))
  const activity = [...detail.activity].sort((a, b) => b.modifiedOn.localeCompare(a.modifiedOn))
  const attention = detail.orders.filter((o) => o.orderStatus === 'Requires Attention').length

  const counts: Partial<Record<AccountSection, { n: number; warn?: boolean }>> = {
    proposals: { n: detail.proposals.length },
    orders: attention ? { n: attention, warn: true } : { n: detail.orders.length },
    notes: { n: detail.files.length + detail.notes.length },
    people: { n: detail.contacts.length + detail.referrals.length },
  }

  // Shown once: reloading the page shouldn't bring the message back.
  useEffect(() => {
    if (handedOver) void navigate(location.pathname + location.search, { replace: true })
  }, [handedOver, navigate, location.pathname, location.search])

  // Land on the section the address names, also after switching sites. The top section scrolls back
  // to the page title. Opening the page jumps there: a smooth scroll aims while fonts are still
  // loading, and stops short once the text wraps differently.
  useEffect(() => {
    const el = section === 'overview' ? top.current : document.getElementById(`sec-${section}`)
    el?.scrollIntoView?.({ behavior: landed.current && !reduceMotion() ? 'smooth' : 'auto', block: 'start' })
    landed.current = true
  }, [section, siteNumber])

  // Highlight the section being read: the last one whose heading has scrolled past the top band.
  useEffect(() => {
    const scroller = top.current?.closest('main')
    if (!scroller) return
    let frame = 0
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const line = scroller.getBoundingClientRect().top + 140
        const atEnd = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4
        const passed = accountSections.filter(
          (sec) =>
            (document.getElementById(`sec-${sec.id}`)?.getBoundingClientRect().top ?? Infinity) <= line,
        )
        const id = atEnd ? accountSections[accountSections.length - 1].id : (passed.at(-1)?.id ?? 'overview')
        setSpied({ from: section, id })
      })
    }
    scroller.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      scroller.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [section])

  const proposalRows = (p: Proposal) => {
    const equipment = [
      p.kwDc !== null && `${formatNumber(p.kwDc)} kW DC`,
      p.panel && `${p.panelQty ?? ''} ${p.panel}`.trim(),
      p.battery && `${p.batteryQty ?? ''} ${p.battery}`.trim(),
    ].filter(Boolean)
    const rows = [
      <ListRow
        key={p.proposalNumber}
        title={`${p.proposalNumber}, ${p.proposalName}`}
        detail={`${p.type}. ${equipment.length ? equipment.join(', ') : 'No design yet'}. Design ${p.designStatus.toLowerCase()}.`}
        end={
          <>
            <StatusChip
              label={
                p.status === 'Accepted' && p.acceptedOn ? `Accepted ${formatDate(p.acceptedOn)}` : p.status
              }
              tone={p.status === 'Accepted' ? 'success' : undefined}
            />
            <Button
              size="small"
              variant="outlined"
              component={RouterLink}
              to={proposalPath(p)}
              aria-label={`View proposal ${p.proposalNumber}`}
            >
              View
            </Button>
          </>
        }
      />,
    ]
    // Round 12 lists the accepted proposal's two documents right under it.
    if (p === main && p.status === 'Accepted')
      rows.push(
        <ListRow
          key={`${p.proposalNumber}-docs`}
          detail="Installation agreement and utility packet"
          end={
            <>
              <StatusChip label={`Agreement ${p.agreement.toLowerCase()}`} tone={docTone(p.agreement)} />
              <StatusChip label={`Packet ${p.utilityPacket.toLowerCase()}`} tone={docTone(p.utilityPacket)} />
            </>
          }
          dense
        />,
      )
    return rows
  }

  // Switching keeps the section being read, so the sites are easy to compare.
  const picker = (
    <SitePicker
      sites={whole.sites}
      picked={siteNumber}
      linkTo={(site) => pathTo(spy, site)}
      needsYou={(site) => siteNeedsYou(whole, site)}
    />
  )

  return (
    <Box
      ref={top}
      sx={{
        scrollMarginTop: 24,
        display: 'grid',
        gap: { xs: 2, lg: 3 },
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: '240px minmax(0, 1fr)' },
        alignItems: 'start',
        maxWidth: 1180,
      }}
    >
      {/* Round 12's second menu: back, the account, its site(s) and its sections. */}
      <Box
        component="nav"
        aria-label="Account sections"
        sx={{
          ...card,
          position: 'sticky',
          // Small screens: right under the top bar, so nothing shows above it (the page has 24px on top).
          top: { xs: -24, lg: 0 },
          zIndex: 2,
          p: 1,
          // As tall as the window allows: below the top bar, with the page's 24px above and below.
          maxHeight: { lg: `calc(100vh - ${layout.topBarHeight + 48}px)` },
          overflowY: { lg: 'auto' },
          display: 'flex',
          flexDirection: { xs: 'row', lg: 'column' },
          gap: { xs: 0.5, lg: 0.25 },
          overflowX: { xs: 'auto', lg: 'hidden' },
          scrollbarWidth: { xs: 'none', lg: 'thin' },
        }}
      >
        <Link
          component={RouterLink}
          to="/accounts"
          color="secondary"
          underline="hover"
          sx={{
            display: { xs: 'none', lg: 'inline-flex' },
            alignItems: 'center',
            gap: 0.75,
            fontWeight: 600,
            py: 1,
            px: 1.5,
          }}
        >
          <ArrowBack fontSize="small" /> All accounts
        </Link>
        <Box sx={{ display: { xs: 'none', lg: 'block' }, px: 1.5, pt: 1, pb: 1.5 }}>
          <Box sx={{ ...textStyle.sectionTitle, fontSize: textStyle.itemTitle.fontSize, lineHeight: 1.3 }}>
            {account.name}
          </Box>
          <Box sx={{ ...textStyle.tiny, fontWeight: 400, color: 'text.secondary', mt: 0.25 }}>
            Account {account.accountNumber}
          </Box>
        </Box>
        {wide && whole.sites.length > 0 && (
          <Box sx={{ flex: 'none', mb: 1 }}>
            <Box sx={{ ...menuLabel, mt: 0 }}>{several ? 'Sites' : 'Site'}</Box>
            {picker}
          </Box>
        )}
        {accountSections.map((s) => {
          const c = counts[s.id]
          const current = spy === s.id
          return (
            <Box
              key={s.id}
              component={RouterLink}
              to={pathTo(s.id)}
              replace
              aria-current={current ? 'location' : undefined}
              sx={{
                flex: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                minHeight: { xs: 40, lg: 36 },
                px: 1.5,
                borderRadius: `${radius.control}px`,
                textDecoration: 'none',
                whiteSpace: 'nowrap',
                ...textStyle.small,
                color: current ? 'text.primary' : 'st.soft',
                fontWeight: current ? 600 : 500,
                bgcolor: current ? 'st.selected' : 'transparent',
                '&:hover': { bgcolor: current ? 'st.selected' : 'action.hover' },
              }}
            >
              <Box component="span" sx={{ flex: 1 }}>
                {s.label}
              </Box>
              {c && c.n > 0 && (
                <Box
                  component="span"
                  aria-label={c.warn ? `${c.n} need attention` : `${c.n}`}
                  sx={{
                    ...textStyle.chip,
                    minWidth: 22,
                    px: 0.75,
                    textAlign: 'center',
                    borderRadius: `${radius.pill}px`,
                    bgcolor: c.warn ? 'st.warnBg' : 'st.pill',
                    color: c.warn ? 'warning.main' : 'st.soft',
                  }}
                >
                  {c.n}
                </Box>
              )}
            </Box>
          )
        })}
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 2, lg: 3 }, minWidth: 0 }}>
        <Box
          component="header"
          sx={{
            ...card,
            p: cardPadding,
            display: 'flex',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: 2,
          }}
        >
          <Box sx={{ flex: '1 1 300px', minWidth: 0 }}>
            <Typography variant="h1">{account.name}</Typography>
            <Typography sx={{ color: 'st.soft', mt: 0.5, overflowWrap: 'anywhere' }}>
              {[account.email, account.phone].filter(Boolean).join(' · ')}
            </Typography>
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '4px 18px',
                mt: 1.25,
                ...textStyle.small,
                color: 'text.secondary',
                '& b': { color: 'text.primary', fontWeight: 600 },
              }}
            >
              <span>
                Account <b>{account.accountNumber}</b>
              </span>
              <span>
                Rep <b>{account.accountRep}</b>
              </span>
              <span>
                Source <b>{account.source}</b>
              </span>
              <span>
                Updated <b>{formatDate(account.lastModified)}</b>
              </span>
              <Box
                component="span"
                sx={{
                  fontWeight: 600,
                  color: account.status === 'Active' ? 'secondary.main' : 'text.secondary',
                }}
              >
                {account.status}
              </Box>
            </Box>
          </Box>
          {/* A proposal is for a site, so an account without one can't have a proposal yet. */}
          <Button
            component={RouterLink}
            to={newProposalPath(account.accountNumber, siteNumber)}
            variant="contained"
            startIcon={<Add />}
            disabled={!sites.length}
          >
            Add Proposal
          </Button>
          {/* Smaller screens have no side menu, so the sites to switch between sit here. */}
          {!wide && several && <Box sx={{ flexBasis: '100%' }}>{picker}</Box>}
          <Box
            role="group"
            aria-label="Requests"
            sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, flexBasis: '100%' }}
          >
            <Button
              size="small"
              variant="outlined"
              disabled={!sites.length}
              onClick={() => setRequesting('design')}
            >
              Design Request
            </Button>
            <Button
              size="small"
              variant="outlined"
              disabled={!sites.length}
              onClick={() => setRequesting('survey')}
            >
              Survey Request
            </Button>
            {comingRequests.map((f) => (
              <Button key={f} size="small" variant="outlined" onClick={() => show(f)}>
                {f}
              </Button>
            ))}
            <Button size="small" variant="outlined" onClick={() => setRequesting('site')}>
              Add Site
            </Button>
          </Box>
        </Box>

        <Section id="overview" title="Where it stands" aside={several ? siteAddress : undefined}>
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
                    ? void navigate(newProposalPath(account.accountNumber, siteNumber))
                    : setRequesting('site')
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
        </Section>

        <Section id="proposals" title="Proposals" aside={detail.proposals.length}>
          <RowList label="Proposals">
            {proposals.length === 0 ? (
              <ListRow detail={muted('No proposals yet.')} dense />
            ) : (
              proposals.flatMap(proposalRows)
            )}
          </RowList>
        </Section>

        <Section
          id="orders"
          title="Orders"
          aside={detail.orders.length}
          help={detail.orders.length ? undefined : 'An order starts when an accepted proposal is submitted.'}
        >
          <RowList label="Orders">
            {detail.orders.length === 0 ? (
              <ListRow detail={muted('No orders yet.')} dense />
            ) : (
              detail.orders.map((o) => (
                <ListRow
                  key={o.proposalNumber}
                  title={`${o.proposalNumber}, ${o.planName}`}
                  detail={`${o.submittedOn ? `Submitted ${formatDate(o.submittedOn)}` : 'Not submitted yet'}. Documents ${o.documentStatus.toLowerCase()}, engineering ${o.engineeringStatus.toLowerCase()}.`}
                  end={
                    <>
                      <StatusChip
                        label={o.orderStatus}
                        tone={o.orderStatus === 'Requires Attention' ? 'warning' : undefined}
                      />
                      <Button
                        size="small"
                        variant="outlined"
                        component={RouterLink}
                        to={proposalPath(o)}
                        aria-label={`View order ${o.proposalNumber}`}
                      >
                        View
                      </Button>
                    </>
                  }
                />
              ))
            )}
          </RowList>
        </Section>

        <Section id="details" title="Site and utility" aside={several ? siteAddress : undefined}>
          {sites.length === 0 && (
            <RowList label="Sites">
              <ListRow detail={muted('No sites yet.')} dense />
            </RowList>
          )}
          {sites.map((s) => (
            <RowList key={s.siteNumber} label={`Site ${s.siteNumber}`}>
              <Box component="li">
                <Facts
                  items={[
                    ['Address', s.address],
                    ['Site', [s.siteNumber, s.type, s.siteName].filter(Boolean).join(', ')],
                    ...(s.companyName ? [['Company', s.companyName] as [string, string]] : []),
                    ['Status', <StatusChip key="status" label={s.siteStatus} />],
                    ['Utility', s.utility],
                    ...(s.ratePlan ? [['Rate plan', s.ratePlan] as [string, string]] : []),
                    ['Usage', s.usageKwh ? `${formatNumber(s.usageKwh)} kWh a year` : 'Not given'],
                    ['Main service', `${s.mainService.serviceRating} AMP`],
                    ['Rep', s.accountRep],
                  ]}
                />
              </Box>
              <ListRow
                detail={
                  <Box component="span" sx={{ color: 'st.soft' }}>
                    Address, permit office, usage, main service, HOA and who signs.
                  </Box>
                }
                end={
                  <Button
                    size="small"
                    variant="outlined"
                    component={RouterLink}
                    to={projectDetailsPath(account.accountNumber, s.siteNumber)}
                  >
                    Edit details
                  </Button>
                }
                dense
              />
            </RowList>
          ))}
        </Section>

        <Section
          id="notes"
          title="Files and notes"
          aside={`${detail.files.length} files, ${detail.notes.length} notes${several ? ' · All sites' : ''}`}
        >
          <RowList label="Notes" showLabel>
            {notes.length === 0 ? (
              <ListRow detail={muted('No notes yet.')} dense />
            ) : (
              notes.map((n, i) => (
                <ListRow
                  key={`note-${i}`}
                  title={`${n.createdBy}, ${formatDateTime(n.modifiedOn)}`}
                  detail={
                    <Box component="span" sx={{ color: 'st.soft' }}>
                      {n.note}
                    </Box>
                  }
                  end={<StatusChip label={n.proposalNumber ? `${n.type}, ${n.proposalNumber}` : n.type} />}
                />
              ))
            )}
          </RowList>
          <RowList label="Files" showLabel>
            {detail.files.map((f) => (
              <ListRow key={f.name} title={f.name} detail={`${f.type} file, ${formatDate(f.date)}`} dense />
            ))}
            <ListRow
              detail={muted(detail.files.length ? 'Add a note or upload more files.' : 'No files yet.')}
              end={
                <>
                  <Button size="small" variant="outlined" onClick={() => show('Add Note')}>
                    Add note
                  </Button>
                  <Button size="small" variant="outlined" onClick={() => show('Upload File(s)')}>
                    Upload
                  </Button>
                </>
              }
              dense
            />
          </RowList>
        </Section>

        <Section
          id="activity"
          title="Activity"
          aside={several ? `${activity.length} · All sites` : activity.length}
        >
          <RowList label="Activity">
            {activity.length === 0 && <ListRow detail={muted('No activity yet.')} dense />}
            {(allActivity ? activity : activity.slice(0, 6)).map((a, i) => (
              <ListRow
                key={`activity-${i}`}
                lead={
                  <Box
                    component="span"
                    sx={{
                      width: 172,
                      flex: 'none',
                      whiteSpace: 'nowrap',
                      ...textStyle.small,
                      color: 'text.secondary',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {formatDateTime(a.modifiedOn)}
                  </Box>
                }
                detail={
                  <>
                    {a.activity}
                    {muted(` · ${a.modifiedBy}`)}
                  </>
                }
                dense
              />
            ))}
          </RowList>
          {activity.length > 6 && (
            <Box>
              <Button size="small" variant="outlined" onClick={() => setAllActivity((v) => !v)}>
                {allActivity ? 'Show less' : `Show all ${activity.length}`}
              </Button>
            </Box>
          )}
        </Section>

        <Section id="people" title="Contacts and referrals" aside={several ? 'All sites' : undefined}>
          <RowList label="Contacts" showLabel>
            {detail.contacts.map((c) => (
              <ListRow key={c.email} title={c.name} detail={`${c.email} · ${c.phone}`} dense />
            ))}
            <ListRow
              detail={muted(
                detail.contacts.length ? `${detail.contacts.length} contacts` : 'No contacts yet.',
              )}
              end={
                <Button size="small" variant="outlined" onClick={() => show('Add Contact')}>
                  Add Contact
                </Button>
              }
              dense
            />
          </RowList>
          <RowList label="Referrals" showLabel>
            {detail.referrals.map((r) => (
              <ListRow
                key={r.email}
                title={r.name}
                detail={`${r.type}, ${r.relation.toLowerCase()} · ${r.phone} · ${r.email}`}
                dense
              />
            ))}
            <ListRow
              detail={muted(
                detail.referrals.length ? `${detail.referrals.length} referrals` : 'No referrals yet.',
              )}
              end={
                <Button size="small" variant="outlined" onClick={() => show('Add Referral')}>
                  Add Referral
                </Button>
              }
              dense
            />
          </RowList>
        </Section>
      </Box>
      {several && (
        <Box role="status" sx={visuallyHiddenSx}>
          Showing {siteAddress}
        </Box>
      )}
      {notice}
      {requesting === 'design' && sites[0] && (
        <DesignRequestDialog
          customer={account.name}
          site={sites[0]}
          onSubmit={async (request) => {
            await onDesignRequest(request)
            setRequesting(null)
            setDone(`Design request sent for ${siteAddress}.`)
          }}
          onClose={() => setRequesting(null)}
        />
      )}
      {requesting === 'survey' && sites[0] && (
        <SurveyRequestDialog
          customer={account.name}
          site={sites[0]}
          onSubmit={async (request) => {
            await onSurveyRequest(request)
            setRequesting(null)
            setDone(`Site survey request sent for ${siteAddress}.`)
          }}
          onClose={() => setRequesting(null)}
        />
      )}
      {requesting === 'site' && (
        <AddSiteDialog
          customer={account.name}
          accountNumber={account.accountNumber}
          findUtilities={findUtilities}
          onSubmit={async (added) => {
            const site = await onAddSite(added)
            setRequesting(null)
            setDone(`${site.address.split(',')[0]} added.`)
            void navigate(accountPath(account.accountNumber, 'overview', site.siteNumber))
          }}
          onClose={() => setRequesting(null)}
        />
      )}
      <Snackbar open={done !== null} autoHideDuration={4000} onClose={() => setDone(null)} message={done} />
    </Box>
  )
}
