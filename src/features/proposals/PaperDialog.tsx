import CloseIcon from '@mui/icons-material/Close'
import PrintOutlined from '@mui/icons-material/PrintOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import GlobalStyles from '@mui/material/GlobalStyles'
import IconButton from '@mui/material/IconButton'
import type { Theme } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useId, type ReactNode } from 'react'

export interface PaperDialogProps {
  title: string
  /** Under the title: whose it is, or how it stands. */
  detail?: ReactNode
  /** Between the title and the buttons, e.g. to switch plans. */
  tools?: ReactNode
  /** After Print. The main one comes last. */
  actions?: ReactNode
  /** There's something to print. */
  ready: boolean
  /** Goes back to the top for another one. */
  pageKey?: string
  onClose: () => void
  children: ReactNode
}

/** Shows a proposal or a document as it looks on paper. Printing prints only the paper. */
export function PaperDialog({
  title,
  detail,
  tools,
  actions,
  ready,
  pageKey,
  onClose,
  children,
}: PaperDialogProps) {
  const titleId = useId()
  const small = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'))
  return (
    <Dialog
      open
      onClose={onClose}
      aria-labelledby={titleId}
      fullWidth
      maxWidth="lg"
      fullScreen={small}
      slotProps={{ paper: { sx: { height: '100%', '@media print': printedPaper } } }}
      sx={{
        '@media print': {
          position: 'static',
          '& .MuiDialog-container': { display: 'block', height: 'auto' },
          '& .MuiBackdrop-root': { display: 'none' },
        },
      }}
    >
      <GlobalStyles
        styles={{
          '@media print': { '#root': { display: 'none' }, body: { overflow: 'visible !important' } },
        }}
      />
      <Box
        sx={{
          display: 'flex',
          displayPrint: 'none',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1.5,
          px: { xs: 2, sm: 2.5 },
          py: 1.5,
          bgcolor: 'background.paper',
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Box sx={{ flex: '1 1 200px', minWidth: 0 }}>
          <Typography id={titleId} variant="h2">
            {title}
          </Typography>
          {detail && (
            <Typography component="div" variant="body2" color="textSecondary">
              {detail}
            </Typography>
          )}
        </Box>
        {tools}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
          <Button
            size="small"
            variant="outlined"
            startIcon={<PrintOutlined />}
            disabled={!ready}
            onClick={() => window.print()}
          >
            Print
          </Button>
          {actions}
        </Box>
        <IconButton aria-label="Close" onClick={onClose} edge="end" sx={{ order: { xs: -1, sm: 0 } }}>
          <CloseIcon />
        </IconButton>
      </Box>
      <Box
        key={pageKey}
        tabIndex={0}
        role="region"
        aria-label={`${title} preview`}
        sx={{
          // Holds the paper's hidden tables, which would otherwise make the window scroll too.
          position: 'relative',
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          p: { xs: 1.5, sm: 3 },
          bgcolor: 'st.page',
          '@media print': { overflow: 'visible', p: 0 },
        }}
      >
        {children}
      </Box>
    </Dialog>
  )
}

const printedPaper = {
  display: 'block',
  height: 'auto',
  maxWidth: 'none',
  maxHeight: 'none',
  m: 0,
  boxShadow: 'none',
  overflow: 'visible',
} as const
