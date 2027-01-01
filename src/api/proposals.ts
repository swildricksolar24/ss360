import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiCreate, apiGet, apiPost } from './client'
import type { SystemSettingsAnswer } from './settings'
import type {
  CustomerProposal,
  DealerInfo,
  NewFiles,
  NewProposal,
  PlanChoice,
  PlanShare,
  ProjectDetails,
  Proposal,
  ProposalCatalog,
  ProposalDocument,
  SavedProposal,
} from './types'

export function useProposals() {
  return useQuery({
    queryKey: ['proposals'],
    queryFn: () => apiGet<Proposal[]>('/proposals'),
  })
}

/** Hides proposals from the list, or shows them again. Finishes once the list has changed. */
export function useSetProposalsHidden() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (change: { proposalNumbers: string[]; hidden: boolean }) =>
      apiPost('/proposals/hidden', change),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['accounts'] })
      return queryClient.invalidateQueries({ queryKey: ['proposals'], exact: true })
    },
  })
}

const sitePath = (accountNumber: string, siteNumber: string) =>
  `/accounts/${accountNumber}/sites/${siteNumber}`

/** Everything a new proposal starts from: the equipment on offer, the dealer's defaults and the site. */
export function useProposalSetup(accountNumber: string, siteNumber: string, enabled = true) {
  return useQuery({
    queryKey: ['proposal-setup', siteNumber],
    enabled,
    queryFn: async () => {
      const [catalog, system, dealer, details] = await Promise.all([
        apiGet<ProposalCatalog>('/proposal-catalog'),
        apiGet<SystemSettingsAnswer>('/settings/system'),
        apiGet<DealerInfo>('/settings/dealer'),
        apiGet<ProjectDetails>(`${sitePath(accountNumber, siteNumber)}/details`),
      ])
      return { catalog, system, dealer, details }
    },
    // Read again each time the page opens, so it never starts from settings that have since changed.
    gcTime: 0,
  })
}

/** Saves a new proposal. Finishes once the account on screen has it. */
export function useAddProposal(accountNumber: string, siteNumber: string) {
  const queryClient = useQueryClient()
  return useMutation({
    /** `fileIds`: the site's files to link to it. Left out, it gets the site's utility bills. */
    mutationFn: ({ proposal, fileIds }: { proposal: NewProposal; fileIds?: string[] }) =>
      apiCreate<Proposal>(`${sitePath(accountNumber, siteNumber)}/proposals`, { ...proposal, fileIds }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['proposals'] })
      return queryClient.invalidateQueries({ queryKey: ['accounts'] })
    },
  })
}

const savedKey = (proposalNumber: string) => ['proposals', proposalNumber]

/** One proposal, with its plans, documents and acknowledgement. */
export function useSavedProposal(proposalNumber: string) {
  return useQuery({
    queryKey: savedKey(proposalNumber),
    queryFn: () => apiGet<SavedProposal>(`/proposals/${proposalNumber}`),
  })
}

/** One plan as the customer sees it. Asked for again each time it opens, as the proposal may have changed. */
export function useCustomerProposal(proposalNumber: string, plan: string) {
  return useQuery({
    queryKey: ['customer-proposal', proposalNumber, plan],
    queryFn: () => apiGet<CustomerProposal>(`/proposals/${proposalNumber}/customer/${plan}`),
    gcTime: 0,
  })
}

/** Generates the plans of a proposal that was just saved, before its page opens. */
export function useGeneratePlans() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (proposalNumber: string) =>
      apiCreate<SavedProposal>(`/proposals/${proposalNumber}/plans`, {}),
    onSuccess: (saved, proposalNumber) => {
      queryClient.setQueryData(savedKey(proposalNumber), saved)
      void queryClient.invalidateQueries({ queryKey: ['proposals'], exact: true })
      for (const key of ['accounts', 'dashboard']) void queryClient.invalidateQueries({ queryKey: [key] })
    },
  })
}

/** What can be done to a saved proposal. Each one finishes once the page shows the change. */
export function useProposalActions(proposalNumber: string) {
  const queryClient = useQueryClient()
  const { mutateAsync } = useMutation({
    // Answers with the proposal as it is now, so the page doesn't have to ask again.
    mutationFn: ({ path, body }: { path: string; body: unknown }) =>
      apiCreate<SavedProposal>(`/proposals/${proposalNumber}/${path}`, body),
    onSuccess: (saved, { path }) => {
      queryClient.setQueryData(savedKey(proposalNumber), saved)
      // Accepting or canceling one changes what can be done with the site's others.
      if (path === 'accept' || path === 'cancel')
        void queryClient.invalidateQueries({ queryKey: ['proposals'], refetchType: 'none' })
      // The lists, the account and the dashboard all show parts of it.
      void queryClient.invalidateQueries({ queryKey: ['proposals'], exact: true })
      for (const key of ['accounts', 'orders', 'sales', 'dashboard', 'design-requests'])
        void queryClient.invalidateQueries({ queryKey: [key] })
    },
  })
  const act = (path: string, body: unknown = {}) => mutateAsync({ path, body })
  return {
    saveContent: (content: NewProposal) => act('content', content),
    generatePlans: () => act('plans'),
    /** Puts another lender's plan in place of one, or in a free letter. */
    changePlan: (plan: string, choice: PlanChoice) => act('plan', { plan, choice }),
    removePlan: (plan: string) => act('remove-plan', { plan }),
    /** Puts a removed plan back as it was. */
    restorePlan: (plan: string) => act('restore-plan', { plan }),
    /** All but Plan A, and any the customer has. They are remembered too. */
    hidePlans: () => act('hide-plans'),
    showPlans: () => act('show-plans'),
    sharePlan: (plan: string, share: PlanShare) => act('share', { plan, share }),
    /** `cancelOther`: the site's accepted proposal is canceled first, and the customer can be told. */
    acceptPlan: (plan: string, options: { cancelOther?: boolean; tellCustomer?: boolean } = {}) =>
      act('accept', { plan, ...options }),
    /** Sends the customer the finance company's credit application. */
    checkCredit: () => act('credit-check'),
    sendDocument: (document: ProposalDocument) => act('documents', { document }),
    /** Keeps new files with the site, and links them to the proposal. */
    addFiles: (files: NewFiles['files']) => act('files', { files }),
    /** Makes exactly these of the site's files part of the proposal. */
    linkFiles: (ids: string[]) => act('link-files', { ids }),
    /** The one note before the order goes in. Left empty, there is none. */
    saveOrderNote: (note: string) => act('order-note', { note }),
    /** One more, once it's in. */
    addOrderNote: (note: string) => act('notes', { note }),
    /** Checks off something the office sent the order back for, or opens it again. */
    setFixed: (id: string, done: boolean) => act('fixed', { id, done }),
    submitOrder: () => act('submit'),
    /** The office's: the design team is done with it. */
    completeDesign: () => act('design-complete'),
    cancel: (tellCustomer = false) => act('cancel', { tellCustomer }),
  }
}
export type ProposalActions = ReturnType<typeof useProposalActions>
