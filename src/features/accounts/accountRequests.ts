import { createContext, useContext } from 'react'
import type { AccountRequest } from './AccountHeader'

/** Opens one of the account's request forms. Null outside an account's page. */
const AccountRequests = createContext<((request: AccountRequest) => void) | null>(null)

export const AccountRequestsProvider = AccountRequests.Provider
/** For a proposal or order inside the account, to start a request without going back up to its card. */
export const useAccountRequests = () => useContext(AccountRequests)
