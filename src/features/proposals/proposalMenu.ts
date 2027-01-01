import type { SvgIconComponent } from '@mui/icons-material'
import AttachFileOutlined from '@mui/icons-material/AttachFileOutlined'
import BatteryChargingFullOutlined from '@mui/icons-material/BatteryChargingFullOutlined'
import ChecklistOutlined from '@mui/icons-material/ChecklistOutlined'
import DescriptionOutlined from '@mui/icons-material/DescriptionOutlined'
import ElectricalServicesOutlined from '@mui/icons-material/ElectricalServicesOutlined'
import ExtensionOutlined from '@mui/icons-material/ExtensionOutlined'
import ForumOutlined from '@mui/icons-material/ForumOutlined'
import PaymentsOutlined from '@mui/icons-material/PaymentsOutlined'
import SolarPowerOutlined from '@mui/icons-material/SolarPowerOutlined'
import StickyNote2Outlined from '@mui/icons-material/StickyNote2Outlined'
import VerifiedUserOutlined from '@mui/icons-material/VerifiedUserOutlined'
import ViewColumnOutlined from '@mui/icons-material/ViewColumnOutlined'
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import type { SectionFill } from '../accounts/detailSections'
import { priceTitle, systemTitle } from './newProposal'

/** The proposal menu's two parts: the site it's for, then one plain list. Their names are for screen readers. */
export const proposalMenuSections = [
  { id: 'site', heading: 'Site', hideHeading: true },
  { id: 'parts', heading: 'Parts of the proposal', hideHeading: true },
] as const

/** Everything a proposal's page has, in its order. The order's parts come once a plan is accepted. */
export const proposalSections = [
  { id: 'system', label: systemTitle, icon: SolarPowerOutlined },
  { id: 'batteries', label: 'Battery', icon: BatteryChargingFullOutlined },
  { id: 'adders', label: 'Adders', icon: ExtensionOutlined },
  { id: 'mainService', label: 'Main Service', icon: ElectricalServicesOutlined },
  { id: 'warranty', label: 'Warranty', icon: VerifiedUserOutlined },
  { id: 'price', label: priceTitle, icon: PaymentsOutlined },
  { id: 'display', label: 'Proposal Information', icon: VisibilityOutlined },
  { id: 'notes', label: 'Internal Notes', icon: StickyNote2Outlined },
  { id: 'files', label: 'Files', icon: AttachFileOutlined },
  { id: 'plans', label: 'Plans', icon: ViewColumnOutlined },
  { id: 'documents', label: 'Documents to Sign', icon: DescriptionOutlined },
  { id: 'orderNotes', label: 'Order Notes', icon: ForumOutlined },
  { id: 'acknowledgement', label: 'Submit Order', icon: ChecklistOutlined },
] as const satisfies readonly { id: string; label: string; icon: SvgIconComponent }[]
export type ProposalSectionId = (typeof proposalSections)[number]['id']

/** These come once a plan is accepted. */
export const orderSections = [
  'documents',
  'orderNotes',
  'acknowledgement',
] as const satisfies readonly ProposalSectionId[]

/** Where a part sits on the page, for the menu and the build panel to scroll to. */
export const proposalAnchor = (id: ProposalSectionId) => `proposal-${id}`

/** One part that is on the page now, with its mark. */
export interface ProposalMenuEntry {
  id: ProposalSectionId
  /** In place of its usual name. */
  label?: string
  count?: number
  fill?: SectionFill
}

export interface ProposalMenuState {
  entries: ProposalMenuEntry[]
  /** The new layout has tabs, not one page: picking an item opens its tab, and `current` is the open one. */
  onPick?: (id: ProposalSectionId) => void
  current?: ProposalSectionId
}

// The menu is in the app's frame, and what is on the proposal's page is known only there (a new
// proposal isn't saved yet), so the page tells the menu.
let shown: ProposalMenuState | null = null
const listeners = new Set<() => void>()
function show(next: ProposalMenuState | null) {
  shown = next
  listeners.forEach((listener) => listener())
}

/** For the proposal's page: says what the menu lists while the page is open. Null leaves the menu alone. */
export function useShowInProposalMenu(state: ProposalMenuState | null) {
  const { onPick, ...data } = state ?? {}
  const key = state ? JSON.stringify(data) : ''
  const pick = useRef(onPick)
  useEffect(() => {
    pick.current = onPick
  })
  const picks = Boolean(onPick)
  useEffect(() => {
    if (!key) return
    show({
      ...(JSON.parse(key) as ProposalMenuState),
      onPick: picks ? (id) => pick.current?.(id) : undefined,
    })
  }, [key, picks])
  const used = Boolean(state)
  useEffect(() => (used ? () => show(null) : undefined), [used])
}

export const useShownProposalMenu = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => shown,
  )
