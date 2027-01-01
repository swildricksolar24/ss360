import Download from '@mui/icons-material/Download'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import { useState } from 'react'
import type { ProposalActions } from '../../api/proposals'
import type { OrderDetail, ProposalDocument, SavedProposal } from '../../api/types'
import { ListRow, PlainTable, RowList, StatusChip, useNotYetBuilt } from '../../components/data'
import { formatCurrency, formatDate } from '../../lib/format'
import { layout } from '../../theme'
import { AccountSection } from '../accounts/AccountSection'
import { OrderAcknowledgement } from '../proposals/OrderAcknowledgement'
import { OrderNotes } from '../proposals/OrderNotes'
import { documentNames } from '../proposals/savedProposal'
import { filesOfSaved, useProposalFiles } from '../proposals/useProposalFiles'
import { FactGrid } from './FactGrid'

const documents: ProposalDocument[] = ['utilityPacket', 'agreement']

const chip = (label: string | null) => <StatusChip label={label} />
const pairSx = {
  display: 'grid',
  alignItems: 'start',
  gap: 1.5,
  gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${layout.pairedCardMinWidth}px), 1fr))`,
}
const columnSx = { display: 'flex', flexDirection: 'column', gap: 1.5, minWidth: 0 }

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
  customer: string
  /** Files and notes can be added here by the dealer and the office alike. */
  actions: OrderPaperActions
}
export type OrderPaperActions = Pick<ProposalActions, 'addFiles' | 'linkFiles' | 'addOrderNote'>

/** Where the order stands and what was sold on the left, its papers on the right, then the equipment. */
export function OrderOverview({ detail, saved, customer, actions }: OrderOverviewProps) {
  const { order, commission, equipment } = detail
  const { show, notice } = useNotYetBuilt()
  const plan = saved.plans[0]
  const { buttons, windows } = useProposalFiles(filesOfSaved(saved, customer, actions))
  const [noteDraft, setNoteDraft] = useState('')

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
      <Box sx={pairSx}>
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
          <AccountSection title="Order Docs" action={<Box sx={{ display: 'flex', gap: 1 }}>{buttons}</Box>}>
            <PlainTable
              label="Order Docs"
              rows={saved.files.map((f) => ({ ...fileParts(f.name), id: f.id, date: f.date }))}
              getRowId={(f) => f.id}
              emptyText="No documents yet."
              columns={[
                { label: 'Title', render: (f) => f.title },
                { label: 'File Format', render: (f) => f.format },
                { label: 'Upload Date', noWrap: true, render: (f) => formatDate(f.date) },
              ]}
            />
          </AccountSection>
        </Box>
      </Box>
      <Box sx={pairSx}>
        <AccountSection title="Order Notes">
          <Box sx={{ color: 'text.secondary' }}>The dealer and the order processing team both see these.</Box>
          <OrderNotes
            notes={saved.orderNotes}
            draft={noteDraft}
            onDraft={setNoteDraft}
            onAdd={actions.addOrderNote}
          />
        </AccountSection>
        <AccountSection title="Order Approval Acknowledgement">
          <OrderAcknowledgement plan={plan} saved={saved.acknowledgement} files={saved.files} locked />
        </AccountSection>
      </Box>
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
      {windows}
      {notice}
    </>
  )
}
