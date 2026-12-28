import HideIcon from '@mui/icons-material/VisibilityOffOutlined'
import ShowIcon from '@mui/icons-material/VisibilityOutlined'
import Button from '@mui/material/Button'
import Snackbar from '@mui/material/Snackbar'
import { useState } from 'react'
import { useSetProposalsHidden } from '../../api/proposals'
import type { Proposal } from '../../api/types'
import type { TableAction } from '../../components/data'

const nothing: ReadonlySet<string> = new Set()

/** As on live, an accepted proposal can't be hidden. One accepted while hidden can still be shown. */
export const canHide = (p: Proposal) => p.hidden === true || p.status !== 'Accepted'

/** What both lists of proposals need for it. */
export interface ProposalListProps {
  proposals: Proposal[]
  /** Leaves proposals out of the list, or puts them back. */
  onHide: (proposals: Proposal[], hidden: boolean) => void
  /** The ticked proposals, by number. */
  selected: ReadonlySet<string>
  onSelectedChange: (selected: ReadonlySet<string>) => void
}

/** Hide and Show for all the ticked proposals at once, in the bar over them and in "Actions". */
export function hideActions({ proposals, selected, onHide }: ProposalListProps): {
  actions: TableAction[]
  actionsHint?: string
} {
  const ticked = proposals.filter((p) => selected.has(p.proposalNumber))
  const hidden = ticked.filter((p) => p.hidden).length
  const accepted = ticked.some((p) => !canHide(p))
  return {
    actions: [
      {
        label: 'Hide',
        icon: <HideIcon fontSize="small" />,
        onSelect: () => onHide(ticked, true),
        disabled: ticked.length === 0 || hidden > 0 || accepted,
      },
      {
        label: 'Show',
        icon: <ShowIcon fontSize="small" />,
        onSelect: () => onHide(ticked, false),
        disabled: ticked.length === 0 || hidden < ticked.length,
      },
    ],
    actionsHint:
      ticked.length === 0
        ? 'Check one or more proposals first'
        : hidden > 0 && hidden < ticked.length
          ? 'Some of these are already hidden'
          : accepted
            ? "Accepted proposals can't be hidden"
            : undefined,
  }
}

interface Result {
  proposals: Proposal[]
  hidden: boolean
  failed: boolean
}

function messageFor({ proposals, hidden, failed }: Result) {
  const several = proposals.length > 1
  const which = several ? `${proposals.length} proposals` : `Proposal ${proposals[0].proposalNumber}`
  if (failed)
    return `Couldn't ${hidden ? 'hide' : 'show'} the ${several ? 'proposals' : 'proposal'}. Check your connection and try again.`
  if (hidden) return `${which} hidden. To see ${several ? 'them' : 'it'}, pick Hidden in Filter.`
  return `${which} ${several ? 'are' : 'is'} back in the list.`
}

/** Hides proposals and shows them again, right away and with an Undo. Render `notice` on the page. */
export function useHideProposal() {
  const { mutateAsync } = useSetProposalsHidden()
  const [selected, setSelected] = useState(nothing)
  // Kept while the message closes, so it doesn't go blank.
  const [result, setResult] = useState<Result | null>(null)
  const [open, setOpen] = useState(false)

  async function setHidden(proposals: Proposal[], hidden: boolean) {
    const proposalNumbers = proposals.map((p) => p.proposalNumber)
    let failed = false
    try {
      await mutateAsync({ proposalNumbers, hidden })
      // They're gone from view, so they shouldn't stay ticked.
      setSelected((ticked) => new Set([...ticked].filter((number) => !proposalNumbers.includes(number))))
    } catch {
      failed = true
    }
    setResult({ proposals, hidden, failed })
    setOpen(true)
  }

  return {
    list: {
      onHide: (proposals: Proposal[], hidden: boolean) => void setHidden(proposals, hidden),
      selected,
      onSelectedChange: setSelected,
    },
    notice: (
      <Snackbar
        key={result && messageFor(result)}
        open={open}
        autoHideDuration={6000}
        onClose={(_, reason) => reason !== 'clickaway' && setOpen(false)}
        message={result && messageFor(result)}
        action={
          result?.hidden && !result.failed ? (
            <Button
              color="inherit"
              size="small"
              onClick={() => {
                setOpen(false)
                void setHidden(result.proposals, false)
              }}
            >
              Undo
            </Button>
          ) : undefined
        }
      />
    ),
  }
}
