import Box from '@mui/material/Box'
import { useId, type ReactNode } from 'react'
import { SectionTitle } from '../../components/data'
import { spanSx, type FieldSpan } from '../../components/form'
import { radius, size } from '../../theme'
import { accountCard, accountCardPadding } from './accountCard'
import { belowHeader } from './stickyHeader'

export interface AccountSectionProps {
  title: string
  /** Muted text after the title, e.g. which site this is about. */
  aside?: ReactNode
  /** A button across from the title. */
  action?: ReactNode
  /** A small button right after the title, e.g. an info icon. */
  info?: ReactNode
  /** For linking to the card, e.g. from the account menu. */
  id?: string
  /** Puts the heading and its button over the card instead of inside it, as on the site page, and gives the card a dark green outline. */
  titleOutside?: boolean
  /** With `titleOutside`: a pale green card, for white cards inside it to stand out on. */
  tinted?: boolean
  children: ReactNode
}

/** One white card on the account page, named by its heading. */
export function AccountSection({
  title,
  aside,
  action,
  info,
  id,
  titleOutside,
  tinted,
  children,
}: AccountSectionProps) {
  const titleId = useId()
  const heading = (
    <Box
      sx={{
        // Over the card, in line with what's inside it.
        px: titleOutside ? accountCardPadding : undefined,
        // With or without a button, so cards side by side start level.
        minHeight: titleOutside ? size.controlSmall : undefined,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 1,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        <SectionTitle id={titleId} title={title} aside={aside} />
        {info}
      </Box>
      {action}
    </Box>
  )
  const card = { display: 'flex', flexDirection: 'column', gap: 1.25, minWidth: 0 } as const
  if (titleOutside)
    return (
      <Box
        component="section"
        id={id}
        tabIndex={id ? -1 : undefined}
        aria-labelledby={titleId}
        sx={{ ...sectionSx, gap: 1 }}
      >
        {heading}
        <Box
          sx={{
            ...card,
            ...accountCard,
            borderColor: 'st.cardOutline',
            p: accountCardPadding,
            ...(tinted && { bgcolor: 'st.toolStrip' }),
          }}
        >
          {children}
        </Box>
      </Box>
    )
  return (
    <Box
      component="section"
      id={id}
      tabIndex={id ? -1 : undefined}
      aria-labelledby={titleId}
      sx={{ ...sectionSx, ...card, ...accountCard, p: accountCardPadding }}
    >
      {heading}
      {children}
    </Box>
  )
}

const sectionSx = {
  // Clear of the top of the page, and of the account's card, when the menu scrolls to it.
  scrollMarginTop: belowHeader,
  '&:focus': { outline: 'none' },
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
} as const

export interface FactsProps {
  /** Label, value and, if wider than one column, how many it takes. An empty value says "Not given". */
  items: [label: string, value: ReactNode, span?: FieldSpan][]
  /** Labels of the fields that can't be left blank when editing. They get a red *. */
  required?: readonly string[]
  /** Columns on wide screens. */
  columns?: 2 | 3
}

/**
 * Label above value, laid out like <FieldGrid>. Each value sits in a box the size of an input, in
 * light gray because it can't be typed in. Inputs are white.
 */
export function Facts({ items, required = [], columns = 3 }: FactsProps) {
  return (
    <Box
      component="dl"
      sx={{
        m: 0,
        display: 'grid',
        columnGap: 2,
        rowGap: 1.5,
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr)',
          sm: 'repeat(2, minmax(0, 1fr))',
          lg: `repeat(${columns}, minmax(0, 1fr))`,
        },
      }}
    >
      {items.map(([label, value, span]) => {
        const missing = value === '' || value === null || value === undefined
        return (
          <Box key={label} sx={[{ minWidth: 0, display: 'flex', flexDirection: 'column' }, spanSx(span)]}>
            <Box component="dt" sx={{ typography: 'subtitle2', mb: 0.5 }}>
              {label}
              {required.includes(label) && (
                <Box component="span" aria-hidden sx={{ color: 'error.main' }}>
                  {' *'}
                </Box>
              )}
            </Box>
            <Box
              component="dd"
              sx={{
                m: 0,
                px: 1.5,
                py: 1,
                flexGrow: 1,
                minHeight: size.input,
                display: 'flex',
                alignItems: 'center',
                border: 1,
                borderColor: 'divider',
                borderRadius: `${radius.control}px`,
                bgcolor: 'st.bg',
                overflowWrap: 'anywhere',
                color: missing ? 'text.secondary' : undefined,
              }}
            >
              {missing ? 'Not given' : value}
            </Box>
          </Box>
        )
      })}
    </Box>
  )
}
