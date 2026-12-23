import Download from '@mui/icons-material/Download'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import type { OrderDetail, ProposalDocument, SavedProposal } from '../../api/types'
import { ListRow, PlainTable, RowList, StatusChip, useNotYetBuilt } from '../../components/data'
import { formatCurrency, formatDate } from '../../lib/format'
import { layout } from '../../theme'
import { AccountSection } from '../accounts/AccountSection'
import { documentNames } from '../proposals/savedProposal'
import { FactGrid } from './FactGrid'

const documents: ProposalDocument[] = ['utilityPacket', 'agreement']

const chip = (label: string | null) => <StatusChip label={label} />
const columnSx = { display: 'flex', flexDirection: 'column', gap: { xs: 2, lg: 3 }, minWidth: 0 }

/** "utility-bill.pdf" is "utility-bill", a PDF. */
function fileParts(name: string) {
  const dot = name.lastIndexOf('.')
  return dot > 0
    ? { title: name.slice(0, dot), format: name.slice(dot + 1).toUpperCase() }
    : { title: name, format: '--' }
}

export interface OrderOverviewProps {
  detail: OrderDetail
  saved: SavedProposal
  /** For the office, which can add papers and sees the dealer's checklist notes. */
  onUpload?: () => void
}

/** Where the order stands and what was sold on the left, its papers on the right, then the equipment. */
export function OrderOverview({ detail, saved, onUpload }: OrderOverviewProps) {
  const { order, commission, equipment } = detail
  const { show, notice } = useNotYetBuilt()
  const plan = saved.plans[0]

  /** Live's download arrow, or "--" when there's no such file. */
  const download = (what: string, name: string, onFile: boolean) =>
    onFile ? (
      <IconButton size="small" aria-label={`${what} for ${name}`} onClick={() => show(`Download ${what}`)}>
        <Download fontSize="small" />
      </IconButton>
    ) : (
      '--'
    )

  return (
    <>
      <Box
        sx={{
          display: 'grid',
          alignItems: 'start',
          gap: { xs: 2, lg: 3 },
          gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${layout.pairedCardMinWidth}px), 1fr))`,
        }}
      >
        <Box sx={columnSx}>
          <AccountSection title="Order Status">
            <FactGrid
              label="Order Status"
              facts={[
                ['Order Status', chip(order.orderStatus)],
                ['Date Submitted', formatDate(order.submittedOn)],
                ['Document Status', chip(order.documentStatus)],
                ['Engineering Status', chip(order.engineeringStatus)],
              ]}
            />
          </AccountSection>
          <AccountSection title="Proposal">
            <FactGrid
              label="Proposal"
              facts={[
                ['Proposal #', order.proposalNumber],
                ['Accepted', formatDate(order.acceptedOn)],
                ['Plan Name', order.planName],
                ...(plan
                  ? ([
                      ['Company', plan.company],
                      ['System Gross Cost', formatCurrency(plan.grossCost)],
                      ['Price Per Watt', formatCurrency(plan.pricePerWatt)],
                      ...(plan.amountFinanced === null
                        ? []
                        : [
                            ['Amount Financed', formatCurrency(plan.amountFinanced)],
                            ['Term (Months)', plan.termMonths],
                            ['APR (%)', plan.apr],
                            ['Monthly Payment', formatCurrency(plan.monthlyPayment)],
                            ['Monthly Payment (ITC Unpaid)', formatCurrency(plan.monthlyPaymentItcUnpaid)],
                          ]),
                    ] as [string, string][])
                  : []),
                ...(commission
                  ? ([['Commission', formatCurrency(commission.net)]] as [string, string][])
                  : []),
              ]}
            />
          </AccountSection>
        </Box>
        <Box sx={columnSx}>
          <AccountSection title="Document Status">
            <RowList label="Document Status">
              {documents.map((document) => (
                <ListRow
                  key={document}
                  dense
                  title={documentNames[document]}
                  end={
                    <>
                      <StatusChip label={order[document]} />
                      <Button
                        size="small"
                        variant="outlined"
                        aria-label={`View ${documentNames[document]}`}
                        onClick={() => show(`View ${documentNames[document]}`)}
                      >
                        View
                      </Button>
                    </>
                  }
                />
              ))}
            </RowList>
          </AccountSection>
          <AccountSection
            title="Addendum(s)"
            action={
              <Button size="small" variant="outlined" onClick={() => show('Request Addendum')}>
                Request Addendum
              </Button>
            }
          >
            <Box sx={{ color: 'text.secondary' }}>No addendums yet.</Box>
          </AccountSection>
          <AccountSection
            title="Order Docs"
            action={
              onUpload && (
                <Button size="small" variant="outlined" onClick={onUpload}>
                  Upload Documents
                </Button>
              )
            }
          >
            <PlainTable
              label="Order Docs"
              rows={saved.files.map((f) => ({ ...fileParts(f.name), addedOn: f.addedOn }))}
              getRowId={(f, i) => `${f.title}-${i}`}
              emptyText="No documents yet."
              columns={[
                { label: 'Title', render: (f) => f.title },
                { label: 'File Format', render: (f) => f.format },
                { label: 'Upload Date', noWrap: true, render: (f) => formatDate(f.addedOn) },
              ]}
            />
          </AccountSection>
        </Box>
      </Box>
      {onUpload && (
        <AccountSection title="Order Checklist Notes">
          <Box sx={{ color: saved.checklist.notes ? undefined : 'text.secondary' }}>
            {saved.checklist.notes || 'The dealer left no notes.'}
          </Box>
        </AccountSection>
      )}
      <AccountSection title="Equipment">
        <PlainTable
          label="Equipment"
          rows={equipment}
          getRowId={(e) => `${e.type}-${e.description}`}
          emptyText="No equipment on this order."
          columns={[
            { label: 'Qty', render: (e) => e.qty },
            { label: 'Description', render: (e) => e.description },
            { label: 'Type', render: (e) => e.type },
            { label: 'Model #', noWrap: true, render: (e) => e.model ?? '--' },
            { label: 'Mfr.', render: (e) => e.maker ?? '--' },
            {
              label: 'Specification',
              align: 'center',
              render: (e) => download('Specification', e.description, e.hasSpecification),
            },
            {
              label: 'Warranty',
              align: 'center',
              render: (e) => download('Warranty', e.description, e.hasWarranty),
            },
          ]}
        />
      </AccountSection>
      {notice}
    </>
  )
}
