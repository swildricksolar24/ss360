import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef } from 'react'
import { apiCreate, apiDelete, apiGet, apiPost, apiPut } from './client'
import type {
  Account,
  AccountFile,
  AccountRepInfo,
  AccountDetail,
  AccountStatus,
  NewAccount,
  NewContact,
  NewFiles,
  NewNote,
  NewReferral,
  NewSite,
  Site,
} from './types'

export function useAccounts() {
  return useQuery({
    queryKey: ['accounts'],
    queryFn: () => apiGet<Account[]>('/accounts'),
  })
}

/** One account and everything on file for it. Asks for nothing until there is an account number. */
export function useAccount(accountNumber: string) {
  return useQuery({
    queryKey: ['accounts', accountNumber],
    queryFn: () => apiGet<AccountDetail>(`/accounts/${accountNumber}`),
    enabled: accountNumber !== '',
  })
}

/** Adds an account, with no sites yet. Finishes once the list of accounts has it. */
export function useAddAccount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (account: NewAccount) => apiCreate<Account>('/accounts', account),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['accounts'] }),
  })
}

/** What the Add Account page sends: the account, its first site unless it's added later, and a note. */
export interface NewCustomer {
  account: NewAccount
  site: NewSite | null
  /** Kept as the account's first note. May be empty. */
  note: string
}

/**
 * Adds an account with its first site and note, in one go. If a later part fails, trying again keeps the
 * account already made instead of adding it twice.
 */
export function useCreateCustomer() {
  const queryClient = useQueryClient()
  const made = useRef<Account | null>(null)
  return useMutation({
    mutationFn: async ({ account, site, note }: NewCustomer) => {
      made.current ??= await apiCreate<Account>('/accounts', account)
      const { accountNumber } = made.current
      const added = site ? await apiCreate<Site>(`/accounts/${accountNumber}/sites`, site) : null
      if (note.trim()) {
        const first: NewNote = { note: note.trim(), pinned: false, popup: false, notify: [] }
        await apiPost(`/accounts/${accountNumber}/notes`, first)
      }
      return { account: made.current, site: added }
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['accounts'] }),
        queryClient.invalidateQueries({ queryKey: ['sites'] }),
      ]),
  })
}

export interface AccountStatusChange {
  accountNumbers: string[]
  status: AccountStatus
  /** Why, when deactivating. Optional. */
  notes?: string
}

/** Activates or deactivates accounts. Finishes once the accounts on screen are up to date. */
export function useSetAccountStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (change: AccountStatusChange) => apiPost('/accounts/status', change),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['accounts'] }),
  })
}

/** Who looks after the account and the dealer they work for. Asks only once `open` is true. */
export function useAccountRep(accountNumber: string, open: boolean) {
  return useQuery({
    queryKey: ['accounts', accountNumber, 'rep'],
    queryFn: () => apiGet<AccountRepInfo>(`/accounts/${accountNumber}/rep`),
    enabled: open,
  })
}

/** Everything Add Account asked about the customer, as Edit Account changes it. */
export type AccountEdit = NewAccount

/** Saves Edit Account. Finishes once the account on screen has the changes. */
export function useUpdateAccount(accountNumber: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (edit: AccountEdit) => apiPost(`/accounts/${accountNumber}/edit`, edit),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['accounts'] }),
  })
}

export interface AccountTransfer {
  accountNumbers: string[]
  /** The user who becomes the account rep. */
  userId: string
}

/** Moves accounts to another user. Finishes once the accounts on screen are up to date. */
export function useTransferAccounts() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (transfer: AccountTransfer) => apiPost('/accounts/transfer', transfer),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['accounts'] }),
  })
}

/** Adds something to an account. Finishes once the account on screen has it. */
function useAddToAccount<T>(accountNumber: string, what: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (added: T) => apiPost(`/accounts/${accountNumber}/${what}`, added),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['accounts'] }),
  })
}

/** A file, note, contact or referral, by the tab it's on. */
export type AccountRecordTab = 'files' | 'notes' | 'contacts' | 'referrals'

/** Changes a note or contact from its side panel. */
export function useChangeRecord(accountNumber: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ tab, id, change }: { tab: AccountRecordTab; id: string; change: object }) =>
      apiPut(`/accounts/${accountNumber}/${tab}/${id}`, change),
    onSuccess: (_, { tab }) => {
      if (tab === 'files') void queryClient.invalidateQueries({ queryKey: ['proposals'] })
      return queryClient.invalidateQueries({ queryKey: ['accounts'] })
    },
  })
}

/** Deletes a file, note, contact or referral from its side panel. */
export function useDeleteRecord(accountNumber: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ tab, id }: { tab: AccountRecordTab; id: string }) =>
      apiDelete(`/accounts/${accountNumber}/${tab}/${id}`),
    onSuccess: (_, { tab }) => {
      if (tab === 'files') void queryClient.invalidateQueries({ queryKey: ['proposals'] })
      return queryClient.invalidateQueries({ queryKey: ['accounts'] })
    },
  })
}

/** Answers with the files as they were saved. Proposals show the site's files, so they are read again too. */
export function useAddFiles(accountNumber: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (added: NewFiles) => apiCreate<AccountFile[]>(`/accounts/${accountNumber}/files`, added),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['proposals'] })
      return queryClient.invalidateQueries({ queryKey: ['accounts'] })
    },
  })
}
export const useAddNote = (accountNumber: string) => useAddToAccount<NewNote>(accountNumber, 'notes')
export const useAddContact = (accountNumber: string) => useAddToAccount<NewContact>(accountNumber, 'contacts')
export const useAddReferral = (accountNumber: string) =>
  useAddToAccount<NewReferral>(accountNumber, 'referrals')
