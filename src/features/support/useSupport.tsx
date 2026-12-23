import Snackbar from '@mui/material/Snackbar'
import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import {
  useReportIssue,
  useRequestRemoteSupport,
  useSendChatAppLink,
  useSupportContacts,
} from '../../api/support'
import { QueryState } from '../../components/data'
import { RemoteSupportDialog } from './RemoteSupportDialog'
import { ReportIssue } from './ReportIssue'
import { SupportContacts } from './SupportContacts'
import { SupportPanel } from './SupportPanel'

/**
 * The Support panel and the windows it leads to. Render `support` once, and call `openSupport` with
 * the button to return the keyboard to afterwards. `onChat` gets the same button.
 */
export function useSupport({ onChat }: { onChat: (button: HTMLElement) => void }) {
  const { pathname, search } = useLocation()
  const [view, setView] = useState<'panel' | 'remote' | 'report' | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const opener = useRef<HTMLElement>(null)
  const lastView = useRef(view)
  /** The chat opens once the panel has slid away, so the keyboard ends up there. */
  const chatNext = useRef(false)
  const contacts = useSupportContacts(view !== null)
  const sendChatLink = useSendChatAppLink()
  const requestCall = useRequestRemoteSupport()
  const reportIssue = useReportIssue()

  const close = () => setView(null)
  // Not when one of the windows took the panel's place.
  const returnKeyboard = () => {
    if (!view) opener.current?.focus()
    if (chatNext.current && opener.current) onChat(opener.current)
    chatNext.current = false
  }
  // The report form has no closing animation to wait for.
  useEffect(() => {
    if (lastView.current === 'report' && !view) opener.current?.focus()
    lastView.current = view
  }, [view])

  function openSupport(button: HTMLElement) {
    // The report form is only out of the way while it records.
    if (view === 'report') return setMessage('Stop the screen recording first.')
    opener.current = button
    setView('panel')
  }

  /** Closes, then says how it went. */
  function closeWith(text: string) {
    setView(null)
    setMessage(text)
  }

  const support = (
    <>
      <SupportPanel
        open={view === 'panel'}
        onClose={close}
        onClosed={returnKeyboard}
        onChat={() => {
          chatNext.current = true
          close()
        }}
        onSendChatLink={async () => {
          await sendChatLink.mutateAsync()
          closeWith('We texted you a link to the chat app.')
        }}
        onRemoteSupport={() => setView('remote')}
        onReportIssue={() => setView('report')}
      >
        <QueryState query={contacts} label="contact details">
          {(teams) => (
            <SupportContacts
              contacts={teams}
              onScheduleMeeting={() =>
                closeWith("The meeting calendar isn't connected in this prototype yet.")
              }
            />
          )}
        </QueryState>
      </SupportPanel>
      <RemoteSupportDialog
        open={view === 'remote'}
        contact={contacts.data?.[0]}
        onRequest={() => requestCall.mutateAsync()}
        onClose={close}
        onClosed={returnKeyboard}
      />
      {view === 'report' && (
        <ReportIssue
          page={pathname + search}
          onSend={async (report) => {
            await reportIssue.mutateAsync(report)
            closeWith('Your report was sent. Thank you.')
          }}
          onClose={close}
        />
      )}
      <Snackbar
        open={message !== null}
        autoHideDuration={5000}
        onClose={(_, reason) => reason !== 'clickaway' && setMessage(null)}
        message={message}
      />
    </>
  )
  return { openSupport, support }
}
