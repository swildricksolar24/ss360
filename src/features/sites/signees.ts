import type { AccountDetail } from '../../api/types'

/** Someone on the account who can sign its documents. */
export interface Signee {
  name: string
  email: string
  title: string | null
}

/** The account holder first, then the account's contacts. */
export const signeesOf = ({ account, contacts }: AccountDetail): Signee[] => [
  { name: account.name, email: account.email, title: account.title },
  ...contacts.map((c) => ({ name: c.name, email: c.email, title: c.title ?? null })),
]
