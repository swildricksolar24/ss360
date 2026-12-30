import ChevronRight from '@mui/icons-material/ChevronRight'
import CloseIcon from '@mui/icons-material/Close'
import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import Dialog from '@mui/material/Dialog'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import { useId } from 'react'
import { focusRing } from '../../components/form/fieldLayout'
import { radius } from '../../theme'
import { proposalKinds, type ProposalKind } from './proposalKinds'

export interface ProposalTypeDialogProps {
  title?: string
  /** Who and where it's for. */
  description?: string
  /** The type it has now, when changing it. */
  current?: ProposalKind
  /** A click on a type picks it: there is no second button to press. */
  onPick: (kind: ProposalKind) => void
  onClose: () => void
}

/** The first step of a new proposal: which type it is. The same window changes the type later. */
export function ProposalTypeDialog({
  title = 'Add Proposal',
  description,
  current,
  onPick,
  onClose,
}: ProposalTypeDialogProps) {
  const id = useId()
  return (
    <Dialog open onClose={onClose} aria-labelledby={`${id}-title`} fullWidth maxWidth="sm">
      <Box sx={{ bgcolor: 'background.paper', p: { xs: 2, sm: 3 }, display: 'grid', gap: 2.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography id={`${id}-title`} variant="h1" component="h2">
              {title}
            </Typography>
            {description && <Typography color="textSecondary">{description}</Typography>}
          </Box>
          <IconButton aria-label="Close" onClick={onClose} edge="end">
            <CloseIcon />
          </IconButton>
        </Box>
        <Box role="group" aria-label="Proposal type" sx={{ display: 'grid', gap: 1.5 }}>
          {proposalKinds.map(({ value, label, description: about, icon: Icon }) => {
            const picked = value === current
            return (
              <ButtonBase
                key={value}
                aria-labelledby={`${id}-${value}`}
                aria-describedby={`${id}-${value}-about`}
                aria-pressed={current ? picked : undefined}
                onClick={() => onPick(value)}
                sx={(theme) => ({
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  p: 2,
                  textAlign: 'left',
                  border: 1,
                  borderColor: picked ? 'st.accentLine' : 'st.line',
                  bgcolor: picked ? 'st.selected' : 'background.paper',
                  borderRadius: `${radius.card}px`,
                  '&:hover': { borderColor: 'st.accentLine', bgcolor: 'st.selected' },
                  '&:focus-visible': focusRing(theme),
                })}
              >
                <Icon sx={{ color: 'secondary.main' }} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography
                    id={`${id}-${value}`}
                    variant="subtitle1"
                    component="span"
                    sx={{ display: 'block' }}
                  >
                    {label}
                  </Typography>
                  <Typography
                    id={`${id}-${value}-about`}
                    variant="body2"
                    component="span"
                    color="textSecondary"
                    sx={{ display: 'block' }}
                  >
                    {about}
                  </Typography>
                </Box>
                <ChevronRight sx={{ color: 'text.secondary' }} />
              </ButtonBase>
            )
          })}
        </Box>
        <Typography variant="body2" color="textSecondary">
          You can change this until you generate plans.
        </Typography>
      </Box>
    </Dialog>
  )
}
