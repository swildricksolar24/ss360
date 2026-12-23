import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiDelete, apiGet, apiPost, apiPut } from './client'
import type { Chat, ChatLinkSuggestion, ChatMessage, NewChatMessage } from './types'

/*
 * The dealer has one general conversation with the Solar Topps team, and one more for each site. Every
 * hook here takes the site number, or nothing for the general one.
 */
const chatKey = (siteNumber?: string) => ['chat', siteNumber ?? 'general']
const chatPath = (siteNumber?: string) =>
  siteNumber === undefined ? '/chat' : `/sites/${encodeURIComponent(siteNumber)}/chat`

/**
 * One conversation. Looks for new messages every few seconds, more often while it is on screen. The
 * live chat has them sent to it instead. Asks for nothing while the site number is ''.
 */
export function useChat(open: boolean, siteNumber?: string) {
  return useQuery({
    queryKey: chatKey(siteNumber),
    queryFn: () => apiGet<Chat>(chatPath(siteNumber)),
    enabled: siteNumber !== '',
    refetchInterval: ({ state }) => (state.status === 'error' ? false : open ? 2000 : 5000),
  })
}

/** Changes something in a conversation, then waits for it as it is now. */
function useChatChange<T>(siteNumber: string | undefined, change: (path: string, input: T) => Promise<void>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: T) => change(chatPath(siteNumber), input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: chatKey(siteNumber) }),
  })
}
const messagePath = (path: string, id: string) => `${path}/messages/${encodeURIComponent(id)}`

export const useSendMessage = (siteNumber?: string) =>
  useChatChange(siteNumber, (path, message: NewChatMessage) => apiPost(`${path}/messages`, message))

export const useEditMessage = (siteNumber?: string) =>
  useChatChange(siteNumber, (path, { id, ...change }: Pick<ChatMessage, 'id' | 'text' | 'links'>) =>
    apiPut(messagePath(path, id), change),
  )

export const useDeleteMessage = (siteNumber?: string) =>
  useChatChange(siteNumber, (path, id: string) => apiDelete(messagePath(path, id)))

/** Adds the signed-in person's reaction, or takes it back. */
export const useReact = (siteNumber?: string) =>
  useChatChange(siteNumber, (path, { id, emoji }: { id: string; emoji: string }) =>
    apiPost(`${messagePath(path, id)}/reactions`, { emoji }),
  )

/** Everything up to this message has been read. Null: nothing has. */
export const useMarkRead = (siteNumber?: string) =>
  useChatChange(siteNumber, (path, lastReadId: string | null) => apiPut(`${path}/last-read`, { lastReadId }))

/** Accounts, sites and proposals to name in a message. Null when nothing is being looked for. */
export function useChatLinks(search: string | null) {
  return useQuery({
    queryKey: ['chat-links', search],
    queryFn: () => apiGet<ChatLinkSuggestion[]>(`/chat/links?search=${encodeURIComponent(search ?? '')}`),
    enabled: search !== null,
    placeholderData: keepPreviousData,
  })
}
