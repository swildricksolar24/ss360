import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiCreate, apiGet, apiPost } from './client'
import type { Account, AccountDetail, AccountStatus, NewAccount } from './types'

export function useAccounts() {
  return useQuery({
    queryKey: ['accounts'],
    queryFn: () => apiGet<Account[]>('/accounts'),
  })
}

export function useAccount(accountNumber: string) {
  return useQuery({
    queryKey: ['accounts', accountNumber],
    queryFn: () => apiGet<AccountDetail>(`/accounts/${accountNumber}`),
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
