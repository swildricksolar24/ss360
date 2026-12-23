import Box from '@mui/material/Box'
import type { OrderReview } from '../../api/types'
import { ListRow, RowList } from '../../components/data'
import { layout, textStyle } from '../../theme'
import { AccountSection } from '../accounts/AccountSection'
import { answeredIn, orderReview, type ReviewPart } from './orderReview'

const columnSx = { display: 'flex', flexDirection: 'column', gap: { xs: 2, lg: 3 }, minWidth: 0 }

/** What the office has checked on the order so far, to read. The dealer's own checklist is on the proposal. */
export function OrderChecklist({ review }: { review: OrderReview }) {
  const [first, ...others] = orderReview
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

function Part({ part, review }: { part: ReviewPart; review: OrderReview }) {
  const { answered, all } = answeredIn(part, review)
  return (
    <AccountSection title={part.title} aside={`${answered} of ${all} answered`}>
      {part.groups.map((group) => (
        <Box key={group.id}>
          <RowList label={group.title ?? part.title} showLabel={group.title !== undefined}>
            {group.questions.map(([id, text]) => (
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
            {review.notes[group.id] && (
              <ListRow
                dense
                detail={
                  <>
                    <Box component="span" sx={{ ...textStyle.label }}>
                      Notes:
                    </Box>{' '}
                    {review.notes[group.id]}
                  </>
                }
              />
            )}
          </RowList>
        </Box>
      ))}
    </AccountSection>
  )
}
