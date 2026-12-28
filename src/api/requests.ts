import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost } from './client'
import type {
  DesignRequest,
  DesignRequestDetail,
  MyRequest,
  NewDesignRequest,
  NewSurveyRequest,
} from './types'

export const designRequestKeys = { all: ['design-requests'] as const }

/** `enabled`: only the office can see requests, so others ask for none. */
export function useDesignRequests(enabled = true) {
  return useQuery({
    queryKey: designRequestKeys.all,
    enabled,
    queryFn: () => apiGet<DesignRequest[]>('/design-requests'),
  })
}

/** The requests the signed-in dealer has sent, about their own sites. */
export function useMyRequests() {
  return useQuery({
    queryKey: [...designRequestKeys.all, 'mine'],
    queryFn: () => apiGet<MyRequest[]>('/my-requests'),
  })
}

/** One request with who sent it and what they asked for. A dealer gets their own only. */
export function useDesignRequest(requestNumber: string) {
  return useQuery({
    queryKey: [...designRequestKeys.all, requestNumber],
    queryFn: () => apiGet<DesignRequestDetail>(`/design-requests/${encodeURIComponent(requestNumber)}`),
  })
}

/** What the office can do with a request. Each one finishes once the page shows the change. */
export function useDesignRequestActions() {
  const queryClient = useQueryClient()
  const { mutateAsync } = useMutation({
    mutationFn: ({
      requestNumber,
      action,
    }: {
      requestNumber: string
      action: 'start' | 'assign' | 'cancel'
    }) => apiPost(`/design-requests/${encodeURIComponent(requestNumber)}/${action}`, {}),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['accounts'] })
      return queryClient.invalidateQueries({ queryKey: designRequestKeys.all })
    },
  })
  return {
    start: (requestNumber: string) => mutateAsync({ requestNumber, action: 'start' }),
    /** Takes it, or gives it up when it's already the signed-in person's. */
    assign: (requestNumber: string) => mutateAsync({ requestNumber, action: 'assign' }),
    cancel: (requestNumber: string) => mutateAsync({ requestNumber, action: 'cancel' }),
  }
}

/** Sends a request about one of an account's sites. Finishes once the account shows it in its activity. */
function useSendRequest<T>(accountNumber: string, path: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (request: T) => apiPost(`/accounts/${accountNumber}/${path}`, request),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: designRequestKeys.all })
      return queryClient.invalidateQueries({ queryKey: ['accounts', accountNumber] })
    },
  })
}

export const useSendDesignRequest = (accountNumber: string) =>
  useSendRequest<NewDesignRequest>(accountNumber, 'design-requests')

/** Tells everyone a site has been surveyed. */
export const useSurveyComplete = (accountNumber: string) =>
  useSendRequest<{ siteNumber: string }>(accountNumber, 'survey-complete')

export const useSendSurveyRequest = (accountNumber: string) =>
  useSendRequest<NewSurveyRequest>(accountNumber, 'survey-requests')
