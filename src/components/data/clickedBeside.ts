import type { MouseEvent } from 'react'

/** Marks a control inside a clickable row or card whose empty parts, or turned-off buttons, aren't the row's. */
export const ownClicks = { 'data-own-clicks': '' }

/**
 * A click on a row or card itself, beside the buttons and fields in it. Not one that ends selecting text,
 * or that comes from a note opened out of it.
 */
export function clickedBeside(event: MouseEvent) {
  const target = event.target as Element
  return (
    event.currentTarget.contains(target) &&
    !target.closest('button, a, input, label, [data-own-clicks]') &&
    !window.getSelection()?.toString()
  )
}
