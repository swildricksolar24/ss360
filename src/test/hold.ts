import { act, fireEvent } from '@testing-library/react'
import { motion } from '../theme/tokens'

const wait = (ms: number) => act(() => new Promise<void>((done) => setTimeout(done, ms)))

/** Presses a hold-to-confirm button and holds it down until it acts. */
export async function holdDown(button: HTMLElement) {
  fireEvent.pointerDown(button, { button: 0 })
  await wait(motion.hold + 150)
}

/** Presses a hold-to-confirm button and lets go well before it acts. */
export async function letGoEarly(button: HTMLElement) {
  fireEvent.pointerDown(button, { button: 0 })
  await wait(motion.hold / 4)
  fireEvent.pointerUp(button)
  await wait(motion.hold)
}
