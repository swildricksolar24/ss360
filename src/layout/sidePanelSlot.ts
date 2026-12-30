import { createContext, useContext } from 'react'

/**
 * Where a page's right side panel goes: beside the page, at the window's right edge, so it stays put while
 * the page scrolls. Undefined outside the app's frame (Storybook), null until the frame is drawn.
 */
const SidePanelSlotContext = createContext<HTMLElement | null | undefined>(undefined)

export const SidePanelSlotProvider = SidePanelSlotContext.Provider
export const useSidePanelSlot = () => useContext(SidePanelSlotContext)
