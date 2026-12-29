import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiCreate, apiDelete, apiGet, apiPost, apiPut } from './client'
import type { AreaChoices, NewSite, ProjectDetails, Site, SiteStatus, Utility } from './types'

export function useSites() {
  return useQuery({
    queryKey: ['sites'],
    queryFn: () => apiGet<Site[]>('/sites'),
  })
}

export interface SiteStatusChange {
  siteNumbers: string[]
  status: SiteStatus
  notes: string
}

/** What can be done from the list of sites, to one or several. Each one finishes once the lists show it. */
export function useSiteActions() {
  const queryClient = useQueryClient()
  const onSuccess = () => {
    void queryClient.invalidateQueries({ queryKey: ['accounts'] })
    return queryClient.invalidateQueries({ queryKey: ['sites'] })
  }
  const status = useMutation({
    mutationFn: (change: SiteStatusChange) => apiPost('/sites/status', change),
    onSuccess,
  })
  const remove = useMutation({
    mutationFn: (siteNumbers: string[]) => apiPost('/sites/delete', { siteNumbers }),
    // Their proposals, orders and commissions are on most pages.
    onSuccess: () => queryClient.invalidateQueries(),
  })
  return {
    setStatus: status.mutateAsync,
    /** Deletes everything on them too: proposals, orders and commissions. */
    remove: remove.mutateAsync,
  }
}

/** Adds a site to an account. Finishes once the account on screen has it. */
export function useAddSite(accountNumber: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (site: NewSite) => apiCreate<Site>(`/accounts/${accountNumber}/sites`, site),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['sites'] })
      return queryClient.invalidateQueries({ queryKey: ['accounts'] })
    },
  })
}

/**
 * Deletes one site from its account page, with its proposals and its own files and notes. Refused
 * (409) for a site with an order or an accepted proposal. Finishes once every list has caught up.
 */
export function useDeleteSite(accountNumber: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (siteNumber: string) => apiDelete(`/accounts/${accountNumber}/sites/${siteNumber}`),
    // Its proposals and records are on most pages.
    onSuccess: () => queryClient.invalidateQueries(),
  })
}

/** Finds the power companies that serve an area, best match first. */
export type FindUtilities = (area: { state: string; zip: string }) => Promise<Utility[]>

export const findUtilities: FindUtilities = ({ state, zip }) =>
  apiGet<Utility[]>(`/utilities?${new URLSearchParams({ state, zip })}`)

/** Finds the permit offices and HOA communities for an area. */
export type FindAreaChoices = (area: { state: string; city: string }) => Promise<AreaChoices>

export const findAreaChoices: FindAreaChoices = ({ state, city }) =>
  apiGet<AreaChoices>(`/area-choices?${new URLSearchParams({ state, city })}`)

const detailsKey = (siteNumber: string) => ['project-details', siteNumber]
const detailsPath = (accountNumber: string, siteNumber: string) =>
  `/accounts/${accountNumber}/sites/${siteNumber}/details`

export function useProjectDetails(accountNumber: string, siteNumber: string) {
  return useQuery({
    queryKey: detailsKey(siteNumber),
    queryFn: () => apiGet<ProjectDetails>(detailsPath(accountNumber, siteNumber)),
    enabled: siteNumber !== '',
  })
}

/** Saves a site's details. Finishes once the account page has them too. */
export function useSaveProjectDetails(accountNumber: string, siteNumber: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (details: ProjectDetails) => apiPut(detailsPath(accountNumber, siteNumber), details),
    onSuccess: (_, details) => {
      queryClient.setQueryData(detailsKey(siteNumber), details)
      void queryClient.invalidateQueries({ queryKey: ['sites'] })
      return queryClient.invalidateQueries({ queryKey: ['accounts'] })
    },
  })
}
