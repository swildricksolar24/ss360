import Add from '@mui/icons-material/Add'
import ArrowBack from '@mui/icons-material/ArrowBack'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link as RouterLink } from 'react-router'
import type { AccountDetail, DocumentStatus, Proposal } from '../../api/types'
import { ListBox, ListRow, SectionTitle, StatusChip, useNotYetBuilt } from '../../components/data'
import { formatDate, formatDateTime, formatNumber } from '../../lib/format'
import { radius, textStyle } from '../../theme'
import { accountStages, mainProposal, nextStep, type StageState } from './accountStatus'
import { accountSections, type AccountSection } from './accountTabs'

const requestForms = ['Design Request', 'Survey Request', 'STF Credit Check', 'Add Site']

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
      sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, scrollMarginTop: { xs: 84, lg: 16 } }}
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
}

/**
 * One account as Round 12's single long page: a section menu on the left, then where the account
 * stands, its proposals, orders, site, files and notes, activity, and people. Each section has its
 * own address (/accounts/:account/:section), so a link lands on it.
 */
export function AccountView({ detail, section }: AccountViewProps) {
  const { account, sites } = detail
  const { show, notice } = useNotYetBuilt()
  // The section being read. It starts at the one the address names and follows the scroll.
  const [spied, setSpied] = useState<{ from: AccountSection; id: AccountSection } | null>(null)
  const spy = spied?.from === section ? spied.id : section
  const [allActivity, setAllActivity] = useState(false)
  const top = useRef<HTMLDivElement>(null)
  const base = `/accounts/${account.accountNumber}`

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

  // Land on the section the address names. The top section scrolls back to the page title.
  useEffect(() => {
    const el = section === 'overview' ? top.current : document.getElementById(`sec-${section}`)
    el?.scrollIntoView?.({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' })
  }, [section])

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
            <Button size="small" variant="outlined" onClick={() => show('Proposal')}>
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

  return (
    <Box
      ref={top}
      sx={{
        scrollMarginTop: 24,
        display: 'grid',
        gap: { xs: 2, lg: 4 },
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: '220px minmax(0, 1fr)' },
        alignItems: 'start',
        maxWidth: 1180,
      }}
    >
      {/* Round 12's second menu: back, the account, its sections, its site and its requests. */}
      <Box
        component="nav"
        aria-label="Account sections"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 2,
          bgcolor: { xs: 'background.default', lg: 'transparent' },
          borderBottom: { xs: 1, lg: 0 },
          borderColor: 'divider',
          py: { xs: 1, lg: 0 },
          display: 'flex',
          flexDirection: { xs: 'row', lg: 'column' },
          gap: 0.5,
          overflowX: { xs: 'auto', lg: 'visible' },
          scrollbarWidth: 'none',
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
        {accountSections.map((s) => {
          const c = counts[s.id]
          const current = spy === s.id
          return (
            <Box
              key={s.id}
              component={RouterLink}
              to={`${base}/${s.id}`}
              replace
              aria-current={current ? 'location' : undefined}
              sx={{
                flex: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                minHeight: 40,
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
        <Box sx={{ display: { xs: 'none', lg: 'flex' }, flexDirection: 'column', gap: 0.5 }}>
          <Box sx={menuLabel}>{sites.length > 1 ? 'Sites' : 'Site'}</Box>
          {sites.map((s) => (
            <Box
              key={s.siteNumber}
              sx={{
                mx: 0.25,
                px: 1.5,
                py: 1.25,
                borderRadius: `${radius.card}px`,
                bgcolor: 'background.paper',
                border: 1,
                borderColor: 'divider',
              }}
            >
              <Box sx={{ ...textStyle.label }}>{s.address.split(',')[0]}</Box>
              <Box sx={{ ...textStyle.tiny, fontWeight: 400, color: 'text.secondary' }}>
                {s.siteNumber}, {s.type}
              </Box>
            </Box>
          ))}
          <Box sx={menuLabel}>Requests</Box>
          {requestForms.map((f) => (
            <Button
              key={f}
              onClick={() => show(f)}
              sx={{
                justifyContent: 'flex-start',
                minHeight: 40,
                px: 1.5,
                color: 'st.soft',
                ...textStyle.small,
                fontWeight: 500,
              }}
            >
              {f}
            </Button>
          ))}
        </Box>
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, minWidth: 0 }}>
        <Box component="header" sx={{ display: 'flex', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
          <Box sx={{ flex: '1 1 300px', minWidth: 0 }}>
            <Typography variant="h1">{account.name}</Typography>
            <Typography sx={{ color: 'st.soft', mt: 0.5, overflowWrap: 'anywhere' }}>
              {account.email} · {account.phone}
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
          <Button variant="contained" startIcon={<Add />} onClick={() => show('Add Proposal')}>
            Add Proposal
          </Button>
          {/* Below the wide layout the request forms leave the side menu and sit here. */}
          <Box
            role="group"
            aria-label="Requests"
            sx={{ display: { xs: 'flex', lg: 'none' }, flexWrap: 'wrap', gap: 1, flexBasis: '100%' }}
          >
            {requestForms.map((f) => (
              <Button key={f} size="small" variant="outlined" onClick={() => show(f)}>
                {f}
              </Button>
            ))}
          </Box>
        </Box>

        <Section id="overview" title="Where it stands">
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
            {next.action?.section && (
              <Button
                component={RouterLink}
                to={`${base}/${next.action.section}`}
                replace
                variant={next.tone === 'need' ? 'contained' : 'outlined'}
              >
                {next.action.label}
              </Button>
            )}
            {next.action?.form && (
              <Button variant="contained" onClick={() => show(next.action!.form!)}>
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
              px: 2,
              py: 1.75,
              display: 'grid',
              gap: 1,
              gridTemplateColumns: 'repeat(7, minmax(84px, 1fr))',
              overflowX: 'auto',
              bgcolor: 'background.paper',
              border: 1,
              borderColor: 'divider',
              borderRadius: `${radius.card}px`,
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
          <ListBox label="Proposals">
            {proposals.length === 0 ? (
              <ListRow detail={muted('No proposals yet.')} dense />
            ) : (
              proposals.flatMap(proposalRows)
            )}
          </ListBox>
        </Section>

        <Section
          id="orders"
          title="Orders"
          aside={detail.orders.length}
          help={detail.orders.length ? undefined : 'An order starts when an accepted proposal is submitted.'}
        >
          <ListBox label="Orders">
            {detail.orders.length === 0 ? (
              <ListRow detail={muted('No orders yet.')} dense />
            ) : (
              detail.orders.map((o) => (
                <ListRow
                  key={o.proposalNumber}
                  title={`${o.proposalNumber}, ${o.planName}`}
                  detail={`${o.submittedOn ? `Submitted ${formatDate(o.submittedOn)}` : 'Not submitted yet'}. Documents ${o.documentStatus.toLowerCase()}, engineering ${o.engineeringStatus.toLowerCase()}.`}
                  end={
                    <StatusChip
                      label={o.orderStatus}
                      tone={o.orderStatus === 'Requires Attention' ? 'warning' : undefined}
                    />
                  }
                />
              ))
            )}
          </ListBox>
        </Section>

        <Section
          id="details"
          title="Site and utility"
          aside={sites.length > 1 ? `${sites.length} sites` : undefined}
        >
          {sites.map((s) => (
            <ListBox key={s.siteNumber} label={`Site ${s.siteNumber}`}>
              <Box component="li">
                <Facts
                  items={[
                    ['Address', s.address],
                    ['Site', `${s.siteNumber}, ${s.type}`],
                    ['Status', <StatusChip key="status" label={s.siteStatus} />],
                    ['Utility', s.utility],
                    ['Usage', `${formatNumber(s.usageKwh)} kWh a year`],
                    ['Rep', s.accountRep],
                  ]}
                />
              </Box>
              <ListRow
                detail={
                  <Box component="span" sx={{ color: 'st.soft' }}>
                    The full Project Details form (main service, HOA and signers) is being rebuilt on the new
                    form template.
                  </Box>
                }
                end={
                  <Button size="small" variant="outlined" onClick={() => show('Project Details')}>
                    Edit details
                  </Button>
                }
                dense
              />
            </ListBox>
          ))}
        </Section>

        <Section
          id="notes"
          title="Files and notes"
          aside={`${detail.files.length} files, ${detail.notes.length} notes`}
        >
          <ListBox label="Notes">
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
          </ListBox>
          <ListBox label="Files">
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
          </ListBox>
        </Section>

        <Section id="activity" title="Activity" aside={activity.length}>
          <ListBox label="Activity">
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
          </ListBox>
          {activity.length > 6 && (
            <Box>
              <Button size="small" variant="outlined" onClick={() => setAllActivity((v) => !v)}>
                {allActivity ? 'Show less' : `Show all ${activity.length}`}
              </Button>
            </Box>
          )}
        </Section>

        <Section id="people" title="Contacts and referrals">
          <ListBox label="Contacts">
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
          </ListBox>
          <ListBox label="Referrals">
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
          </ListBox>
        </Section>
      </Box>
      {notice}
    </Box>
  )
}
