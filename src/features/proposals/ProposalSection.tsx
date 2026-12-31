import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { FormSection } from '../../components/form'
import { AccountSection } from '../accounts/AccountSection'
import { proposalAnchor, type ProposalSectionId } from './proposalMenu'

export interface ProposalSectionProps {
  title: string
  description?: ReactNode
  /** Its place in the proposal's menu. */
  part?: ProposalSectionId
  /** 3 in a window, where it's an ordinary form card. */
  headingLevel?: 2 | 3
  action?: ReactNode
  /** A pale green card, for white cards inside it to stand out on. */
  tinted?: boolean
  children: ReactNode
}

/** One part of a proposal's page, like the account page's: its heading, then a card outlined in green. */
export function ProposalSection({
  title,
  description,
  part,
  headingLevel = 2,
  action,
  tinted,
  children,
}: ProposalSectionProps) {
  if (headingLevel === 3)
    return (
      <FormSection title={title} description={description} headingLevel={3} action={action}>
        <Box sx={bodySx}>{children}</Box>
      </FormSection>
    )
  return (
    <AccountSection
      titleOutside
      tinted={tinted}
      title={title}
      id={part && proposalAnchor(part)}
      action={action}
    >
      <Box sx={bodySx}>
        {description && (
          <Typography variant="body2" color="textSecondary">
            {description}
          </Typography>
        )}
        {children}
      </Box>
    </AccountSection>
  )
}

// What's inside goes by the room in the card, not the window's.
const bodySx = {
  display: 'flex',
  flexDirection: 'column',
  gap: 1.5,
  minWidth: 0,
  containerType: 'inline-size',
} as const
