import CheckCircle from '@mui/icons-material/CheckCircle'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router'
import type { ProposalDocument, SavedProposal } from '../../api/types'
import { ListRow, RowList, StatusChip } from '../../components/data'
import { formatDate } from '../../lib/format'
import { orderPath } from '../../lib/paths'
import { textStyle } from '../../theme'
import { callToActionSx } from './callToAction'
import { OrderAcknowledgement } from './OrderAcknowledgement'
import { maxNoteLength, OrderNotes } from './OrderNotes'
import { ProposalSection } from './ProposalSection'
import { documentNames, isSentBack, orderWithDealer } from './savedProposal'

const documents: ProposalDocument[] = ['agreement', 'utilityPacket']

interface StepProps {
  /** Left out once there are no steps to take, for a plain circle. */
  number?: number
  title: string
  /** What to do here, in a sentence or two. */
  hint?: string
  done?: boolean
  /** Across from the title. */
  actions?: ReactNode
  /** The line down the side ends here. */
  last?: boolean
  children?: ReactNode
}

/** One step on the line that runs down the side of the card, from the first to the last. */
const Step = ({ number, title, hint, done = false, actions, last = false, children }: StepProps) => (
  <Box component="li" sx={{ display: 'flex', gap: 1.5 }}>
    <Box sx={{ flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      {done ? (
        <CheckCircle
          titleAccess="Done"
          color="secondary"
          // As wide as a number.
          sx={{ fontSize: (theme) => theme.spacing(3) }}
        />
      ) : (
        <Box
          // The list counts for a screen reader.
          aria-hidden
          sx={{
            width: (theme) => theme.spacing(3),
            height: (theme) => theme.spacing(3),
            display: 'grid',
            placeItems: 'center',
            borderRadius: '50%',
            border: 1,
            borderColor: 'st.accentLine',
            bgcolor: 'st.selected',
            color: 'secondary.main',
            ...textStyle.chip,
          }}
        >
          {number}
        </Box>
      )}
      {!last && (
        <Box
          sx={{ flex: 1, my: 0.5, borderLeft: 2, borderColor: done ? 'secondary.main' : 'st.accentLine' }}
        />
      )}
    </Box>
    <Box
      sx={{
        flex: 1,
        minWidth: 0,
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr)',
        gap: 1,
        pb: last ? 0 : 2.5,
      }}
    >
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
        <Box sx={{ flex: '1 1 220px', minWidth: 0 }}>
          {/* Level with the number beside it. */}
          <Typography variant="h3" sx={{ lineHeight: (theme) => theme.spacing(3) }}>
            {title}
          </Typography>
          {hint && (
            <Typography variant="body2" color="textSecondary">
              {hint}
            </Typography>
          )}
        </Box>
        {actions && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>{actions}</Box>
        )}
      </Box>
      {children}
    </Box>
  </Box>
)

export interface OrderStepsProps {
  saved: SavedProposal
  /** For the office to look at. */
  readOnly: boolean
  /** The buttons that add files. */
  fileButtons: ReactNode
  /** What is in the note's box. Until the order is submitted, the page saves it (OrderNoteBar). */
  noteDraft: string
  onNoteDraft: (draft: string) => void
  /** Adds one more, once the order is submitted. */
  onAddNote?: (note: string) => Promise<unknown>
  /** Opens the document, which has the button that sends it for signature. */
  onShare: (document: ProposalDocument) => void
  onSubmit: () => void
  onCancel: () => void
}

/**
 * An accepted proposal's way to an order: steps on one line, each with what to do. The first three help
 * approval along, and can be done before or after the last. Once it's submitted, the line starts with that
 * and the same parts follow. With the office, they are only to read.
 */
export function OrderSteps({
  saved,
  readOnly,
  fileButtons,
  noteDraft,
  onNoteDraft,
  onAddNote,
  onShare,
  onSubmit,
  onCancel,
}: OrderStepsProps) {
  const { proposal, files, submittedOn, acknowledgement } = saved
  // One that was sent back has its own steps (orders/OrderFixes).
  const withDealer = !readOnly && orderWithDealer(proposal) && !isSentBack(proposal)
  /** Numbered while there are steps to take. */
  const step = (number: number) => (withDealer ? number : undefined)
  const hint = (text: string) => (readOnly ? undefined : text)

  return (
    <ProposalSection
      part="order"
      title={withDealer ? 'Submit Order' : 'Order'}
      description={
        withDealer &&
        "Send the documents, attach files and add a note, then submit the order. If we need anything else, we'll let you know."
      }
    >
      <Box component="ol" aria-label="Order steps" sx={{ m: 0, p: 0, listStyle: 'none' }}>
        {submittedOn && !withDealer && (
          <Step
            title="Order Submitted"
            hint={formatDate(submittedOn)}
            done
            actions={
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
        )}
        <Step
          number={step(1)}
          title={withDealer ? 'Send Documents' : 'Documents'}
          hint={hint('Share opens each one, ready to send for signature.')}
          done={documents.every((d) => proposal[d] !== 'Not Sent')}
        >
          <RowList label="Documents">
            {documents.map((document) => {
              const status = proposal[document]
              // Signed, or with the office, there is only something to read.
              const share = readOnly || status === 'Signed' ? 'View' : 'Share'
              return (
                <ListRow
                  key={document}
                  dense
                  detail={documentNames[document]}
                  end={
                    <>
                      <StatusChip
                        label={status === 'Sent' ? 'Out for Signature' : status}
                        tone={status === 'Sent' ? 'info' : undefined}
                      />
                      <Button
                        size="small"
                        variant="outlined"
                        aria-label={`${share} ${documentNames[document]}`}
                        onClick={() => onShare(document)}
                      >
                        {share}
                      </Button>
                    </>
                  }
                />
              )
            })}
          </RowList>
        </Step>
        <Step
          number={step(2)}
          title={withDealer ? 'Attach Files' : 'Files'}
          hint={hint('The utility bill, photos or anything else for the order.')}
          done={files.length > 0}
          actions={fileButtons}
        >
          {files.length > 0 && (
            <RowList label="Order Files">
              {files.map(({ id, name, date }) => (
                <ListRow
                  key={id}
                  dense
                  detail={
                    <Box component="span" sx={{ overflowWrap: 'anywhere' }}>
                      {name}
                    </Box>
                  }
                  end={
                    <Typography variant="body2" color="textSecondary">
                      Added {formatDate(date)}
                    </Typography>
                  }
                />
              ))}
            </RowList>
          )}
        </Step>
        <Step
          number={step(3)}
          title={withDealer ? 'Add a Note' : 'Order Notes'}
          hint={hint(
            withDealer
              ? 'Optional. Anything the order processing team should know.'
              : 'You and the order processing team both see these.',
          )}
          done={saved.orderNotes.length > 0}
          last={!withDealer && !acknowledgement}
        >
          {withDealer ? (
            <TextField
              fullWidth
              multiline
              minRows={2}
              value={noteDraft}
              onChange={(event) => onNoteDraft(event.target.value)}
              slotProps={{ htmlInput: { maxLength: maxNoteLength, 'aria-label': 'Order Note' } }}
            />
          ) : (
            <OrderNotes notes={saved.orderNotes} draft={noteDraft} onDraft={onNoteDraft} onAdd={onAddNote} />
          )}
        </Step>
        {withDealer ? (
          <Step
            number={4}
            title="Review and Submit"
            hint="See what approval takes, then send the order in."
            last
          >
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              <Button variant="contained" sx={callToActionSx} onClick={onSubmit}>
                Submit Order
              </Button>
              <Button variant="outlined" onClick={onCancel}>
                Cancel Proposal
              </Button>
            </Box>
          </Step>
        ) : (
          acknowledgement && (
            <Step title="Order Approval Acknowledgement" done last>
              <OrderAcknowledgement plan={saved.plans[0]} saved={acknowledgement} />
            </Step>
          )
        )}
      </Box>
    </ProposalSection>
  )
}
