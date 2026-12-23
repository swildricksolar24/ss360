import type { DocumentStatus } from '../../api/types'
import { StatusChip } from '../../components/data'

/** The office's lists use live's longer word for a document that was sent. */
export function DocumentChip({ status }: { status: DocumentStatus }) {
  return status === 'Sent' ? (
    <StatusChip label="Out for Signature" tone="info" />
  ) : (
    <StatusChip label={status} />
  )
}
