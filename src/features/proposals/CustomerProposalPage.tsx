import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import PrintOutlined from '@mui/icons-material/PrintOutlined'
import { useParams } from 'react-router'
import { useCustomerProposal } from '../../api/proposals'
import { QueryState } from '../../components/data'
import { layout } from '../../theme'
import { ProposalPaper } from './ProposalPaper'

/** /proposal/:proposalNumber/:plan. What the link in a shared proposal opens: no menus and no sign-in. */
export function CustomerProposalPage() {
  const { proposalNumber = '', plan = '' } = useParams()
  const query = useCustomerProposal(proposalNumber, plan)
  return (
    <Box
      component="main"
      sx={{ minHeight: '100dvh', p: { xs: 1.5, sm: 3 }, bgcolor: 'st.page', '@media print': { p: 0 } }}
    >
      <QueryState query={query} label="this proposal">
        {(proposal) => (
          <>
            <Box
              sx={{
                maxWidth: layout.paperWidth,
                mx: 'auto',
                mb: 1.5,
                display: 'flex',
                displayPrint: 'none',
                justifyContent: 'flex-end',
              }}
            >
              <Button
                size="small"
                variant="outlined"
                startIcon={<PrintOutlined />}
                onClick={() => window.print()}
              >
                Print
              </Button>
            </Box>
            <ProposalPaper proposal={proposal} ownPage />
          </>
        )}
      </QueryState>
    </Box>
  )
}
