import { useMatch, useSearchParams } from 'react-router'
import { useAccount } from '../../api/accounts'
import type { Site } from '../../api/types'
import { accountPath } from '../../lib/paths'
import { recordSite, siteToOpen } from '../accounts/accountSites'
import type { AccountMenuItem } from '../accounts/useAccountMenu'
import {
  proposalAnchor,
  proposalSections,
  useShownProposalMenu,
  type ProposalMenuState,
} from './proposalMenu'

/** Until the page says what it has. */
const whileLoading: ProposalMenuState = {
  entries: proposalSections
    // The order comes once a plan is accepted.
    .filter(({ id }) => id !== 'order')
    .map(({ id }) => ({ id })),
}

export interface ProposalMenuData {
  items: AccountMenuItem[]
  /** The proposal's number, or "New" for one that isn't saved yet. */
  title: string
  /** The account it's for, at its proposals. */
  back: { to: string; label: string }
  /** The site it's for. Not there until the account has loaded. */
  site?: Site
  onePage: boolean
}

export function proposalMenuItems(state: ProposalMenuState): AccountMenuItem[] {
  return proposalSections.flatMap(({ id, label, icon }) => {
    const entry = state.entries.find((e) => e.id === id)
    if (!entry) return []
    const anchor = proposalAnchor(id)
    return [
      {
        ...entry,
        label: entry.label ?? label,
        icon,
        section: 'parts',
        to: `#${anchor}`,
        ...(state.onPick ? { onSelect: () => state.onPick!(id) } : { anchor }),
        current: state.current === id,
      },
    ]
  })
}

/**
 * The menu for the proposal in the address: a new one, a saved one or one being edited. It takes the
 * place of its account's menu. Undefined on every other page.
 */
export function useProposalMenu(): ProposalMenuData | undefined {
  const page = useMatch('/accounts/:accountNumber/proposals/:proposalNumber/*')
  const [params] = useSearchParams()
  const { accountNumber = '', proposalNumber = '' } = page?.params ?? {}
  const { data } = useAccount(accountNumber)
  const state = useShownProposalMenu()
  if (!page) return undefined
  const isNew = proposalNumber === 'new'
  const site = isNew
    ? (params.get('site') ?? (data && siteToOpen(data)))
    : data && recordSite(data, proposalNumber)
  return {
    items: proposalMenuItems(state ?? whileLoading),
    title: isNew ? 'New' : proposalNumber,
    back: {
      to: accountPath(accountNumber, 'proposals', data && data.sites.length > 1 && site ? site : undefined),
      label: 'Back to Account',
    },
    site: data?.sites.find((s) => s.siteNumber === site),
    onePage: !state?.onPick,
  }
}
