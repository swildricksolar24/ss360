import Box from '@mui/material/Box'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { headerSpaceVar, stickyHeaderAttribute } from './stickyHeader'

/**
 * Keeps an account's or a proposal's card at the top of the page while the rest scrolls under it. Measures
 * how much room it takes into a CSS variable on what holds it, for where scrolled-to parts stop.
 */
export function StickyCard({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  // As the page appears, so a page that opens at one of its parts stops in the right place.
  useLayoutEffect(() => {
    const header = ref.current
    const holder = header?.parentElement
    if (!header || !holder) return
    const measure = () => {
      const stays = getComputedStyle(header).position === 'sticky'
      if (stays) holder.style.setProperty(headerSpaceVar, `${header.offsetHeight}px`)
      else holder.style.removeProperty(headerSpaceVar)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(header)
    return () => observer.disconnect()
  }, [])
  return (
    <Box
      ref={ref}
      {...stickyHeaderAttribute}
      sx={(theme) => ({
        // On wider screens the card stays at the top, so its buttons and whose it is are always in view.
        // The page's color above and below it (as deep as the gaps around it) hides what scrolls under
        // it. Phones and small tablets have too little room for it to stay.
        [theme.breakpoints.up('md')]: {
          position: 'sticky',
          // Up through the page's top padding, to the very top of the window.
          top: theme.spacing(-3),
          zIndex: theme.zIndex.appBar,
          bgcolor: 'st.page',
          // The breadcrumb's gap above it, and the page's gap under it.
          pt: 2,
          mt: -2,
          pb: 2,
          mb: -2,
        },
        [theme.breakpoints.up('lg')]: { pb: 3, mb: -3 },
      })}
    >
      {children}
    </Box>
  )
}
