import CloseIcon from '@mui/icons-material/Close'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { useId, useState } from 'react'
import type { SupportContact } from '../../api/types'
import { ListRow, RowList } from '../../components/data'
import { useFormSending } from '../../components/form'
import { joinOnline, quickSupportDownload } from './quickSupport'

export interface RemoteSupportDialogProps {
  open: boolean
  /** Who to call or email when this doesn't work. Left out while it loads. */
  contact?: SupportContact
  /** Asks the team to call. The window stays open with an error if this fails. */
  onRequest: () => Promise<void>
  onClose: () => void
  /** Called once the window has gone. */
  onClosed?: () => void
}

/** Ways to let the support team see your screen, through TeamViewer. Same as the live portal's. */
export function RemoteSupportDialog({ open, onClose, onClosed, ...rest }: RemoteSupportDialogProps) {
  const titleId = useId()
  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby={titleId}
      fullWidth
      maxWidth="sm"
      disableRestoreFocus
      slotProps={{ transition: { onExited: onClosed } }}
    >
      {/* Mounted fresh each time it opens, so it starts from the choices again. */}
      <Body titleId={titleId} onClose={onClose} {...rest} />
    </Dialog>
  )
}

function Body({
  titleId,
  contact,
  onRequest,
  onClose,
}: Omit<RemoteSupportDialogProps, 'open' | 'onClosed'> & { titleId: string }) {
  const [requested, setRequested] = useState(false)
  const { state, send } = useFormSending()

  if (requested)
    return (
      <>
        <DialogTitle id={titleId}>We got your request</DialogTitle>
        <DialogContent>
          <Typography role="status">
            Someone will call the phone number on your account soon, with a link that lets them help on your
            screen.
          </Typography>
          {contact && (
            <Typography sx={{ mt: 2 }}>
              Questions? Email <Link href={`mailto:${contact.email}`}>{contact.email}</Link>.
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button variant="contained" onClick={onClose} autoFocus>
            Done
          </Button>
        </DialogActions>
      </>
    )

  const newTab = { target: '_blank', rel: 'noopener noreferrer' }
  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', pr: 2 }}>
        <DialogTitle id={titleId} sx={{ flex: 1 }}>
          Remote Support
        </DialogTitle>
        <IconButton aria-label="Close" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </Box>
      <DialogContent>
        <Typography>
          We use TeamViewer QuickSupport to see your screen. Open it, then enter the session code we give you.
        </Typography>
        <RowList label="Ways to connect">
          <ListRow
            title="In your browser"
            detail="Nothing to download."
            end={
              <Button variant="contained" href={joinOnline} {...newTab}>
                Join Online
              </Button>
            }
          />
          <ListRow
            title="With the app"
            detail="Nothing to install. For Windows, macOS, Linux, Android and iOS."
            end={
              <Button variant="outlined" href={quickSupportDownload(navigator.userAgent)} {...newTab}>
                Download
              </Button>
            }
          />
          <ListRow
            title="No session code yet?"
            detail="We'll call the phone number on your account and send you a link."
            end={
              <Button
                variant="outlined"
                loading={state === 'sending'}
                onClick={async () => setRequested(await send(onRequest))}
              >
                Request a Call
              </Button>
            }
          />
        </RowList>
        {state === 'failed' && (
          <Alert severity="error">Couldn't send your request. Check your connection and try again.</Alert>
        )}
        {contact && (
          <Typography variant="body2" color="textSecondary" sx={{ mt: 2 }}>
            Trouble opening it? Call{' '}
            <Link href={`tel:+1${contact.phones[0].replace(/\D/g, '')}`} noWrap>
              +1 {contact.phones[0]}
            </Link>
            .
          </Typography>
        )}
      </DialogContent>
    </>
  )
}
