import { createContext } from 'react'

/**
 * Whether optional fields say "(optional)" in their labels. On by default; a form part where the red
 * asterisk alone tells required from optional turns it off with `NoOptionalMarks`.
 */
export const OptionalMarks = createContext(true)
