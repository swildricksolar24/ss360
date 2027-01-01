import CheckCircle from '@mui/icons-material/CheckCircle'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { useId, type ReactNode } from 'react'
import { Link as RouterLink } from 'react-router'
import type { ProposalDocument, SavedProposal } from '../../api/types'
import { ListRow, RowList, StatusChip } from '../../components/data'
import { formatDate } from '../../lib/format'
import { orderPath } from '../../lib/paths'
import { textStyle } from '../../theme'
import { OrderAcknowledgement } from './OrderAcknowledgement'
import { OrderNotes } from './OrderNotes'
import { ProposalSection } from './ProposalSection'
import { documentNames, isSentBack, orderWithDealer } from './savedProposal'
import { StillNeeded } from './StillNeeded'

const documents: ProposalDocument[] = ['agreement', 'utilityPacket']

interface StepProps {
  /** Left out when there is nothing to do but read. */
  number?: number
  title: string
  /** What it's for, in a few words. */
  hint?: string
  done?: boolean
  last?: boolean
  children: ReactNode
}

/** Its number, or a check once it's done, on a line that leads to the next one. */
function Step({ number, title, hint, done = false, last = false, children }: StepProps) {
  const titleId = useId()
  return (
    <Box component="li" aria-labelledby={titleId} sx={{ display: 'flex', gap: 1.5 }}>
      {number && (
        <Box sx={{ flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
          {done ? (
            <CheckCircle titleAccess="Done" color="secondary" />
          ) : (
            <Box
              aria-hidden
              sx={{
                width: (theme) => theme.spacing(3),
                height: (theme) => theme.spacing(3),
                display: 'grid',
                placeItems: 'center',
                borderRadius: '50%',
                // The last one is what it all leads to.
                bgcolor: last ? 'primary.main' : 'st.selected',
                color: last ? 'primary.contrastText' : 'secondary.main',
                ...textStyle.chip,
              }}
            >
              {number}
            </Box>
          )}
          {!last && <Box sx={{ flex: 1, borderLeft: 1, borderColor: 'st.accentLine' }} />}
        </Box>
      )}
      <Box sx={{ flex: 1, minWidth: 0, display: 'grid', gap: 1, pb: last ? 0 : 2 }}>
        <Box>
          <Typography variant="h3" id={titleId} sx={{ minHeight: (theme) => theme.spacing(3) }}>
            {title}
          </Typography>
          {hint && (
            <Typography variant="body2" color="textSecondary">
              {hint}
            </Typography>
          )}
        </Box>
        {children}
      </Box>
    </Box>
  )
}

export interface OrderStepsProps {
  saved: SavedProposal
  /** For the office to look at. */
  readOnly: boolean
  /** The buttons that add files. */
  fileButtons: ReactNode
  onUploadBill?: () => void
  noteDraft: string
  onNoteDraft: (draft: string) => void
  onAddNote?: (note: string) => Promise<unknown>
  onPreview: (document: ProposalDocument) => void
  onSend: (document: ProposalDocument) => void
  onSubmit: () => void
}

/**
 * An accepted proposal's way to an order, in one card. The first three steps help approval along, and can
 * be done before or after the last. With the office, the same parts are only to read.
 */
export function OrderSteps({
  saved,
  readOnly,
  fileButtons,
  onUploadBill,
  noteDraft,
  onNoteDraft,
  onAddNote,
  onPreview,
  onSend,
  onSubmit,
}: OrderStepsProps) {
  const { proposal, files } = saved
  // One that was sent back has its own steps (orders/OrderFixes).
  const withDealer = !readOnly && orderWithDealer(proposal) && !isSentBack(proposal)
  const hasBill = files.some((f) => f.type === 'Utility')
  /** Numbered while there are steps to take. */
  const step = (number: number) => (withDealer ? number : undefined)

  return (
    <ProposalSection
      part="order"
      title={withDealer ? 'Submit Order' : 'Order'}
      description={
        withDealer
          ? 'Steps 1 to 3 help the order get approved faster. You can submit before or after they are done.'
          : undefined
      }
    >
      {saved.submittedOn && (
        <RowList label="Order">
          <ListRow
            title="Order Submission"
            detail={`Submitted ${formatDate(saved.submittedOn)}`}
            end={
              <>
                <StatusChip label={proposal.orderStatus ?? '--'} />
                {!readOnly && proposal.orderStatus && (
                  <Button size="small" variant="outlined" component={RouterLink} to={orderPath(proposal)}>
                    View Order
                  </Button>
                )}
              </>
            }
          />
        </RowList>
      )}
      <Box component="ol" aria-label="Order steps" sx={{ m: 0, p: 0, listStyle: 'none' }}>
        <Step
          number={step(1)}
          title={withDealer ? 'Send the Documents' : 'Documents'}
          hint={withDealer ? 'The customer signs both by email.' : undefined}
          done={documents.every((d) => proposal[d] !== 'Not Sent')}
        >
          <RowList label="Documents">
            {documents.map((document) => {
              const status = proposal[document]
              return (
                <ListRow
                  key={document}
                  title={documentNames[document]}
                  detail={`${status === 'Not Sent' ? 'Goes' : 'Went'} to ${saved.signers[document]}`}
                  end={
                    <>
                      <StatusChip
                        label={status === 'Sent' ? 'Out for Signature' : status}
                        tone={status === 'Sent' ? 'info' : undefined}
                      />
                      <Button
                        size="small"
                        variant="outlined"
                        aria-label={`Preview ${documentNames[document]}`}
                        onClick={() => onPreview(document)}
                      >
                        Preview
                      </Button>
                      {!readOnly && status !== 'Signed' && (
                        <Button
                          size="small"
                          variant="outlined"
                          aria-label={`${status === 'Sent' ? 'Send Again' : 'Send'}: ${documentNames[document]}`}
                          onClick={() => onSend(document)}
                        >
                          {status === 'Sent' ? 'Send Again' : 'Send'}
                        </Button>
                      )}
                    </>
                  }
                />
              )
            })}
          </RowList>
        </Step>
        <Step
          number={step(2)}
          title={withDealer ? 'Add the Utility Bill and Files' : 'Files'}
          hint={withDealer ? "The proposal's files are already here." : undefined}
          done={hasBill}
        >
          <RowList label="Order Files">
            {!hasBill && (
              <ListRow
                title="Utility Bill"
                detail="Needed for approval"
                end={
                  onUploadBill && (
                    <Button size="small" variant="outlined" onClick={onUploadBill}>
                      Add Utility Bill
                    </Button>
                  )
                }
              />
            )}
            {files.map(({ id, name, type, date }) => (
              <ListRow
                key={id}
                title={name}
                detail={`Added ${formatDate(date)}`}
                end={type === 'Utility' && <StatusChip label="Utility Bill" tone="success" />}
              />
            ))}
          </RowList>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>{fileButtons}</Box>
        </Step>
        <Step
          number={step(3)}
          title={withDealer ? 'Leave a Note' : 'Order Notes'}
          hint={withDealer ? 'Anything the order processing team should know.' : undefined}
          done={saved.orderNotes.length > 0}
        >
          <OrderNotes notes={saved.orderNotes} draft={noteDraft} onDraft={onNoteDraft} onAdd={onAddNote} />
        </Step>
        {withDealer ? (
          <Step
            number={4}
            title="Submit the Order"
            hint="You'll see what approval takes, then acknowledge it and submit."
            last
          >
            <StillNeeded saved={saved} />
            <Button variant="contained" onClick={onSubmit} sx={{ justifySelf: 'start' }}>
              Submit Order
            </Button>
          </Step>
        ) : (
          saved.acknowledgement && (
            <Step title="Order Approval Acknowledgement" last>
              <OrderAcknowledgement plan={saved.plans[0]} saved={saved.acknowledgement} />
            </Step>
          )
        )}
      </Box>
    </ProposalSection>
  )
}
