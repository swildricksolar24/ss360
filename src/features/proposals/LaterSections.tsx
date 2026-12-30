import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { ListRow, RowList, StatusChip } from '../../components/data'
import { checklistGroups } from './checklistQuestions'
import { ProposalSection } from './ProposalSection'
import { documentNames } from './savedProposal'

const Note = ({ children }: { children: ReactNode }) => (
  <Typography color="textSecondary">{children}</Typography>
)

/** Plans, before there are any. */
export function PlansLater({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <ProposalSection part="plans" title="Plans">
      <Note>{children}</Note>
      {action}
    </ProposalSection>
  )
}

/** The order's documents and checklist before a plan is accepted: what is coming, with nothing to do yet. */
export function OrderLater({ canceled = false }: { canceled?: boolean }) {
  const waiting = canceled ? (
    <StatusChip label="Canceled" tone="neutral" />
  ) : (
    <StatusChip label="Not Started" tone="neutral" />
  )
  return (
    <>
      <ProposalSection part="documents" title="Documents and order">
        <Note>
          {canceled
            ? 'This proposal was canceled, so it has no order.'
            : 'These start once the customer accepts a plan.'}
        </Note>
        <RowList label="Documents and order">
          {[...Object.values(documentNames), 'Order Documents', 'Order Submission'].map((name) => (
            <ListRow key={name} dense title={name} end={waiting} />
          ))}
        </RowList>
      </ProposalSection>
      <ProposalSection part="checklist" title="Order Checklist">
        <Note>
          {canceled
            ? 'The checklist was not needed.'
            : "You answer these before submitting the order. It's good to have them ready."}
        </Note>
        {!canceled &&
          checklistGroups({ termMonths: 1 }).map((group) => (
            <RowList key={group.title} label={group.title} showLabel>
              {group.questions.map((q) => (
                <ListRow key={q.id} compact detail={q.text} />
              ))}
            </RowList>
          ))}
      </ProposalSection>
    </>
  )
}
