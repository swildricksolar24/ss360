import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { ProposalSection } from './ProposalSection'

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
