import { useMutation, useQuery } from '@tanstack/react-query'
import { apiGet, apiPost } from './client'
import type { IssueReport, SupportContact } from './types'

/** The teams a dealer can call or email. Loaded once they are needed. */
export function useSupportContacts(enabled: boolean) {
  return useQuery({
    queryKey: ['support-contacts'],
    queryFn: () => apiGet<SupportContact[]>('/support/contacts'),
    enabled,
  })
}

/** Texts the signed-in person a link to the chat app. */
export const useSendChatAppLink = () =>
  useMutation({ mutationFn: () => apiPost('/support/chat-app-link', {}) })

/** Asks the support team to call the signed-in person and help on their screen. */
export const useRequestRemoteSupport = () =>
  useMutation({ mutationFn: () => apiPost('/support/remote-support', {}) })

export const useReportIssue = () =>
  useMutation({ mutationFn: (report: IssueReport) => apiPost('/support/issues', report) })
