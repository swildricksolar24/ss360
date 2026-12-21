import { useQuery } from '@tanstack/react-query'
import { apiGet } from './client'
import type { Account, AccountDetail } from './types'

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
