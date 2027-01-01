import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router'
import type { AcknowledgementId, ProposalDocument, SavedProposal } from '../../api/types'
import { ListRow, RowList, StatusChip } from '../../components/data'
import { formatDate } from '../../lib/format'
import { orderPath } from '../../lib/paths'
import { acknowledgementIds } from './acknowledgements'
import { OrderAcknowledgement } from './OrderAcknowledgement'
import { OrderNotes } from './OrderNotes'
import type { ProposalSectionId } from './proposalMenu'
import { ProposalSection } from './ProposalSection'
import { canSubmitOrder, documentNames, orderWithDealer } from './savedProposal'

const documents: ProposalDocument[] = ['agreement', 'utilityPacket']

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
  onAcknowledge: (checked: AcknowledgementId[]) => Promise<unknown>
  onPreview: (document: ProposalDocument) => void
  onSend: (document: ProposalDocument) => void
  onSubmit: () => void
}

/**
 * An accepted proposal's way to an order, in four steps. Only the last is required: the documents, files
 * and notes help the order through, and can follow once it's in. With the office, the steps are only to read.
 */
export function OrderSteps({
  saved,
  readOnly,
  fileButtons,
  onUploadBill,
  noteDraft,
  onNoteDraft,
  onAddNote,
  onAcknowledge,
  onPreview,
  onSend,
  onSubmit,
}: OrderStepsProps) {
  const { proposal, plans, files, acknowledgement } = saved
  const withDealer = !readOnly && orderWithDealer(proposal)
  const ready = canSubmitOrder(saved)
  const wanted = acknowledgementIds(plans[0])
  const checked = wanted.filter((id) => acknowledgement.checked.includes(id)).length
  const allSigned = documents.every((d) => proposal[d] === 'Signed')
  const allSent = documents.every((d) => proposal[d] !== 'Not Sent')

  /** Numbered while there are steps to take. */
  const step = (
    number: number,
    title: string,
    done: string | false,
    children: ReactNode,
    { part, required }: { part?: ProposalSectionId; required?: boolean } = {},
  ) => (
    <ProposalSection
      part={part}
      title={withDealer ? `${number}. ${title}` : title}
      action={
        withDealer && (
          <StatusChip
            label={done || (required ? 'Required' : 'Optional')}
            tone={done ? 'success' : required ? 'warning' : 'neutral'}
          />
        )
      }
    >
      {children}
    </ProposalSection>
  )

  return (
    <Box sx={{ display: 'grid', gap: 1.5, minWidth: 0 }}>
      {saved.submittedOn && (
        <ProposalSection title="Order">
          <RowList label="Order">
            <ListRow
              title="Order Submission"
              detail={`Submitted ${formatDate(saved.submittedOn)}`}
              end={
                <>
                  <StatusChip label={proposal.orderStatus ?? '--'} />
                  {!readOnly && (
                    <Button size="small" variant="outlined" component={RouterLink} to={orderPath(proposal)}>
                      View Order
                    </Button>
                  )}
                </>
              }
            />
          </RowList>
        </ProposalSection>
      )}
      {step(
        1,
        'Documents to Sign',
        allSigned ? 'Signed' : allSent && 'Sent',
        <>
          {withDealer && (
            <Typography color="textSecondary">
              The customer signs these. The order can go in before they are sent or signed.
            </Typography>
          )}
          <RowList label="Documents to Sign">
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
        </>,
        { part: 'documents' },
      )}
      {step(
        2,
        'Order Files',
        files.length > 0 && 'Added',
        <>
          {withDealer && (
            <Typography color="textSecondary">
              The proposal's files go with the order. A utility bill on file for the site is added for you.
            </Typography>
          )}
          {files.length > 0 ? (
            <RowList label="Order Files">
              {files.map(({ id, name, type, date }) => (
                <ListRow
                  key={id}
                  dense
                  title={name}
                  detail={`Added ${formatDate(date)}`}
                  end={type === 'Utility' && <StatusChip label="Utility" tone="neutral" />}
                />
              ))}
            </RowList>
          ) : (
            <Box sx={{ color: 'text.secondary' }}>No files yet.</Box>
          )}
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>{fileButtons}</Box>
        </>,
      )}
      {step(
        3,
        'Order Notes',
        saved.orderNotes.length > 0 && 'Added',
        <>
          {withDealer && <Typography color="textSecondary">The order processing team sees these.</Typography>}
          <OrderNotes notes={saved.orderNotes} draft={noteDraft} onDraft={onNoteDraft} onAdd={onAddNote} />
        </>,
        { part: 'orderNotes' },
      )}
      {step(
        4,
        'Order Approval Acknowledgement',
        checked === wanted.length && 'Complete',
        <>
          {withDealer && (
            <Typography color="textSecondary">
              Check each one to show you know what approval takes. Nothing here has to be done yet.
            </Typography>
          )}
          <OrderAcknowledgement
            plan={plans[0]}
            saved={acknowledgement}
            files={files}
            locked={!withDealer}
            onSave={onAcknowledge}
            onUploadBill={onUploadBill}
          />
          {withDealer && (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
              <Button variant="contained" disabled={!ready} onClick={onSubmit}>
                Submit Order
              </Button>
              <Typography variant="body2" color="textSecondary" role="status">
                {checked} of {wanted.length} checked
              </Typography>
            </Box>
          )}
        </>,
        { part: 'acknowledgement', required: true },
      )}
    </Box>
  )
}
