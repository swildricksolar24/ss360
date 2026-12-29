/**
 * The account's card stays at the top of the page on wider screens while the rest scrolls under it.
 * The page measures how much room it takes into this CSS variable, so a part scrolled to (from the menu,
 * or a link) stops just under the card instead of behind it.
 */
export const headerSpaceVar = '--account-header-space'

/** Where a part of the account page stops when scrolled to. 24px from the top when the card doesn't stay. */
export const belowHeader = `var(${headerSpaceVar}, 24px)`

/** Marks the card that stays put, for the menu's "part on screen" line. */
export const stickyHeaderAttribute = { 'data-sticky-header': '' }

/** The bottom of the card that stays put, while it does, or the top of the page. */
export function headerBottom(main: HTMLElement) {
  const header = document.querySelector<HTMLElement>('[data-sticky-header]')
  if (!header || getComputedStyle(header).position !== 'sticky') return main.getBoundingClientRect().top
  return header.getBoundingClientRect().bottom
}
