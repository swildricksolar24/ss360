import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost } from './client'
import type { DesignRequest, NewDesignRequest, NewSurveyRequest } from './types'

export const designRequestKeys = { all: ['design-requests'] as const }

export function useDesignRequests() {
  return useQuery({
    queryKey: designRequestKeys.all,
    queryFn: () => apiGet<DesignRequest[]>('/design-requests'),
  })
}

/** Sends a request about one of an account's sites. Finishes once the account shows it in its activity. */
function useSendRequest<T>(accountNumber: string, path: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (request: T) => apiPost(`/accounts/${accountNumber}/${path}`, request),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['accounts', accountNumber] }),
  })
}

export const useSendDesignRequest = (accountNumber: string) =>
  useSendRequest<NewDesignRequest>(accountNumber, 'design-requests')

export const useSendSurveyRequest = (accountNumber: string) =>
  useSendRequest<NewSurveyRequest>(accountNumber, 'survey-requests')
