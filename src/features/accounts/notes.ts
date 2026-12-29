import type { AccountNote } from '../../api/types'
import type { SignedInUser } from '../auth/signedInUser'

/** The live portal's limit. */
export const maxNote = 2400

/** Only whoever wrote a note can change or delete it. */
export const wroteIt = (note: Pick<AccountNote, 'createdBy'>, user: Pick<SignedInUser, 'name' | 'email'>) =>
  note.createdBy === (user.name ?? user.email)
