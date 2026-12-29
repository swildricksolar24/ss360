import { createContext, useContext } from 'react'

/**
 * Where a page wants a form's Save bar: an element at the very end of the page, kept at the bottom of
 * the window, so the bar stays in view however far past the form the page scrolls. Without one, the
 * bar stays under its form.
 */
const ActionBarSlotContext = createContext<HTMLElement | null>(null)

export const ActionBarSlotProvider = ActionBarSlotContext.Provider
export const useActionBarSlot = () => useContext(ActionBarSlotContext)
