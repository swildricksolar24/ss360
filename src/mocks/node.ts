import { setupServer } from 'msw/node'
import { handlers } from './handlers'

/** The same fake API for unit tests (started in src/test/setup.ts). */
export const server = setupServer(...handlers)
