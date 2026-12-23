import { layout } from '../../theme'

/** Where the window is, from the screen's right and bottom edges, and how tall. */
export interface ChatPlace {
  right: number
  bottom: number
  tall: boolean
}
/** The live chat's: bottom right, as tall as the page. */
export const startingPlace: ChatPlace = { right: layout.chatRight, bottom: layout.chatBottom, tall: true }
