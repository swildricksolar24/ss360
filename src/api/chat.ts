import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiDelete, apiGet, apiPost, apiPut } from './client'
import type {
  Chat,
  ChatCampaign,
  ChatLinkSuggestion,
  ChatMessage,
  ChatPerson,
  NewChatCampaign,
  NewChatMessage,
} from './types'

/*
 * The dealer has one general conversation with the Solar Topps team, and one more for each site. The
 * office has one with each person. Every hook here takes the site number, `personRoom(id)`, or nothing
 * for the general one.
 */
export const personRoom = (personId: string) => `person/${personId}`
const chatKey = (siteNumber?: string) => ['chat', siteNumber ?? 'general']
const chatPath = (siteNumber?: string) =>
  siteNumber === undefined
    ? '/chat'
    : siteNumber.startsWith('person/')
      ? `/people/${encodeURIComponent(siteNumber.slice('person/'.length))}/chat`
      : `/sites/${encodeURIComponent(siteNumber)}/chat`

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

const peopleKey = ['chat-people']

/** Everyone the office can write to. Looks for new messages every few seconds, like the chats. */
export function useChatPeople() {
  return useQuery({
    queryKey: peopleKey,
    queryFn: () => apiGet<ChatPerson[]>('/chat/people'),
    refetchInterval: ({ state }) => (state.status === 'error' ? false : 5000),
  })
}

/** Changes several people in the list at once. */
export function useChangeChatPeople() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (change: { ids: string[]; favorite?: boolean; read?: true }) =>
      apiPost('/chat/people', change),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['chat'] })
      return queryClient.invalidateQueries({ queryKey: peopleKey })
    },
  })
}

const campaignsKey = ['chat-campaigns']

/** The messages the signed-in person sent to several people at once, newest first. */
export const useChatCampaigns = () =>
  useQuery({ queryKey: campaignsKey, queryFn: () => apiGet<ChatCampaign[]>('/chat/campaigns') })

export function useSendCampaign() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (campaign: NewChatCampaign) => apiPost('/chat/campaigns', campaign),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['chat'] })
      void queryClient.invalidateQueries({ queryKey: peopleKey })
      return queryClient.invalidateQueries({ queryKey: campaignsKey })
    },
  })
}

/** Changes something in a conversation, then waits for it as it is now. */
function useChatChange<T>(siteNumber: string | undefined, change: (path: string, input: T) => Promise<void>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: T) => change(chatPath(siteNumber), input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: peopleKey })
      return queryClient.invalidateQueries({ queryKey: chatKey(siteNumber) })
    },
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
