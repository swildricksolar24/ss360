import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiCreate, apiGet, apiPut } from './client'
import type {
  DealerInfo,
  NewRole,
  PortalRole,
  ProposalBranding,
  SystemChoices,
  SystemSettings,
  WithStandard,
} from './types'

export type SystemSettingsAnswer = WithStandard<SystemSettings> & { choices: SystemChoices }

const key = (part: string) => ['settings', part]

export function useDealerInfo() {
  return useQuery({ queryKey: key('dealer'), queryFn: () => apiGet<DealerInfo>('/settings/dealer') })
}

export function useSystemSettings() {
  return useQuery({
    queryKey: key('system'),
    queryFn: () => apiGet<SystemSettingsAnswer>('/settings/system'),
  })
}

export function useProposalBranding() {
  return useQuery({
    queryKey: key('proposals'),
    queryFn: () => apiGet<WithStandard<ProposalBranding>>('/settings/proposals'),
  })
}

export function useRoles() {
  return useQuery({ queryKey: key('roles'), queryFn: () => apiGet<PortalRole[]>('/settings/roles') })
}

export function useAddRole() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (role: NewRole) => apiCreate<PortalRole>('/settings/roles', role),
    onSuccess: (added) =>
      queryClient.setQueryData(key('roles'), (old?: PortalRole[]) => old && [...old, added]),
  })
}

export function useSaveDealerInfo() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (info: DealerInfo) => apiPut('/settings/dealer', info),
    onSuccess: (_, info) => queryClient.setQueryData(key('dealer'), info),
  })
}

export function useSaveSystemSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (settings: SystemSettings) => apiPut('/settings/system', settings),
    onSuccess: (_, saved) =>
      queryClient.setQueryData(key('system'), (old?: SystemSettingsAnswer) => old && { ...old, saved }),
  })
}

export function useSaveProposalBranding() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (branding: ProposalBranding) => apiPut('/settings/proposals', branding),
    onSuccess: (_, saved) =>
      queryClient.setQueryData(
        key('proposals'),
        (old?: WithStandard<ProposalBranding>) => old && { ...old, saved },
      ),
  })
}
