import Box from '@mui/material/Box'
import type { OrderReview } from '../../api/types'
import { ListRow, RowList } from '../../components/data'
import { layout, textStyle } from '../../theme'
import { AccountSection } from '../accounts/AccountSection'
import { answeredIn, asked, picked, reviewParts, type ReviewGroup, type ReviewPart } from './orderReview'

const columnSx = { display: 'flex', flexDirection: 'column', gap: { xs: 2, lg: 3 }, minWidth: 0 }

/** What the office has checked on the order so far, to read. The dealer's own checklist is on the proposal. */
export function OrderChecklist({ review, financed }: { review: OrderReview; financed: boolean }) {
  const [first, ...others] = reviewParts(financed)
  return (
    <Box
      sx={{
        display: 'grid',
        alignItems: 'start',
        gap: { xs: 2, lg: 3 },
        gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${layout.pairedCardMinWidth}px), 1fr))`,
      }}
    >
      <Part part={first} review={review} />
      <Box sx={columnSx}>
        {others.map((part) => (
          <Part key={part.title} part={part} review={review} />
        ))}
      </Box>
    </Box>
  )
}

/** The group's own notes, and those that belong to an answer, such as the survey's. */
function notesOf(group: ReviewGroup, { answers, notes }: OrderReview): [label: string, note: string][] {
  const boxes = asked(group.questions, answers).flatMap((q) => picked(q, answers)?.noteBox ?? [])
  return [...boxes, { id: group.id, label: 'Notes' }].flatMap(({ id, label }) =>
    notes[id] ? [[label, notes[id]] as [string, string]] : [],
  )
}

function Part({ part, review }: { part: ReviewPart; review: OrderReview }) {
  const { answered, all } = answeredIn(part, review)
  return (
    <AccountSection title={part.title} aside={`${answered} of ${all} answered`}>
      {part.groups.map((group) => (
        <Box key={group.id}>
          <RowList label={group.title ?? part.title} showLabel={group.title !== undefined}>
            {asked(group.questions, review.answers).map(({ id, text }) => (
              <Box
                key={id}
                component="li"
                sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 1.25 }}
              >
                <span>{text}</span>
                <Box
                  component="span"
                  sx={{
                    flexShrink: 0,
                    fontWeight: review.answers[id] ? 600 : undefined,
                    color: review.answers[id] ? undefined : 'text.secondary',
                  }}
                >
                  {review.answers[id] ?? 'Not answered'}
                </Box>
              </Box>
            ))}
            {notesOf(group, review).map(([label, note]) => (
              <ListRow
                key={label}
                dense
                detail={
                  <>
                    <Box component="span" sx={{ ...textStyle.label }}>
                      {label}:
                    </Box>{' '}
                    {note}
                  </>
                }
              />
            ))}
          </RowList>
        </Box>
      ))}
    </AccountSection>
  )
}
