import Box from '@mui/material/Box'
import Checkbox from '@mui/material/Checkbox'
import type { ReactNode } from 'react'
import type { OrderFix } from '../../api/types'
import { ListRow, RowList, StatusChip } from '../../components/data'
import { formatDate } from '../../lib/format'
import { fixText } from './fixReasons'

export interface FixListProps {
  fixes: readonly OrderFix[]
  /** Checks one off or opens it again. Left out where they are only to read. */
  onCheck?: (fix: OrderFix, done: boolean) => void
  /** The button that takes care of one. */
  actionFor?: (fix: OrderFix) => ReactNode
}

/** What the office sent an order back for, and which of it is done. */
export function FixList({ fixes, onCheck, actionFor }: FixListProps) {
  return (
    <RowList label="To fix">
      {fixes.map((fix) => {
        const { title, note } = fixText(fix)
        const { done } = fix
        return (
          <ListRow
            key={fix.id}
            lead={
              onCheck && (
                <Checkbox
                  color="secondary"
                  checked={done !== null}
                  onChange={(event) => onCheck(fix, event.target.checked)}
                  slotProps={{ input: { 'aria-label': `Done: ${title}` } }}
                  sx={{ m: -1 }}
                />
              )
            }
            title={
              <Box
                component="span"
                sx={{ overflowWrap: 'anywhere', color: done ? 'text.secondary' : undefined }}
              >
                {title}
              </Box>
            }
            detail={
              <>
                {note && (
                  <Box
                    component="span"
                    sx={{
                      display: 'block',
                      typography: 'body1',
                      overflowWrap: 'anywhere',
                      whiteSpace: 'pre-wrap',
                      color: done ? undefined : 'text.primary',
                    }}
                  >
                    {note}
                  </Box>
                )}
                {done
                  ? `Done by ${done.by}, ${formatDate(done.on)}`
                  : `Asked by ${fix.by}, ${formatDate(fix.on)}`}
              </>
            }
            end={onCheck ? !done && actionFor?.(fix) : <StatusChip label={done ? 'Done' : 'Not Done'} />}
          />
        )
      })}
    </RowList>
  )
}
