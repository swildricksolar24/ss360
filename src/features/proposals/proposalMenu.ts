import type { SvgIconComponent } from '@mui/icons-material'
import BatteryChargingFullOutlined from '@mui/icons-material/BatteryChargingFullOutlined'
import ChecklistOutlined from '@mui/icons-material/ChecklistOutlined'
import DescriptionOutlined from '@mui/icons-material/DescriptionOutlined'
import ElectricalServicesOutlined from '@mui/icons-material/ElectricalServicesOutlined'
import ExtensionOutlined from '@mui/icons-material/ExtensionOutlined'
import InfoOutlined from '@mui/icons-material/InfoOutlined'
import PaymentsOutlined from '@mui/icons-material/PaymentsOutlined'
import SolarPowerOutlined from '@mui/icons-material/SolarPowerOutlined'
import StickyNote2Outlined from '@mui/icons-material/StickyNote2Outlined'
import VerifiedUserOutlined from '@mui/icons-material/VerifiedUserOutlined'
import ViewColumnOutlined from '@mui/icons-material/ViewColumnOutlined'
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import type { SectionFill } from '../accounts/detailSections'

/** The proposal menu's parts. */
export const proposalMenuSections = [
  { id: 'build', heading: 'Build' },
  { id: 'terms', heading: 'Price and Terms' },
  { id: 'order', heading: 'Plans and Order' },
] as const

/** Everything a proposal's page has, in its order. All of it shows from the start, also what comes later. */
export const proposalSections = [
  { id: 'overview', label: 'Overview', icon: InfoOutlined, section: 'build' },
  { id: 'system', label: 'System', icon: SolarPowerOutlined, section: 'build' },
  { id: 'batteries', label: 'Battery', icon: BatteryChargingFullOutlined, section: 'build' },
  { id: 'adders', label: 'Adders', icon: ExtensionOutlined, section: 'build' },
  { id: 'mainService', label: 'Main Service', icon: ElectricalServicesOutlined, section: 'build' },
  { id: 'price', label: 'Price', icon: PaymentsOutlined, section: 'terms' },
  { id: 'warranty', label: 'Warranty', icon: VerifiedUserOutlined, section: 'terms' },
  { id: 'display', label: 'Display in Proposal', icon: VisibilityOutlined, section: 'terms' },
  { id: 'notes', label: 'Notes', icon: StickyNote2Outlined, section: 'terms' },
  { id: 'plans', label: 'Plans', icon: ViewColumnOutlined, section: 'order' },
  { id: 'documents', label: 'Documents', icon: DescriptionOutlined, section: 'order' },
  { id: 'checklist', label: 'Order Checklist', icon: ChecklistOutlined, section: 'order' },
] as const satisfies readonly { id: string; label: string; icon: SvgIconComponent; section: string }[]
export type ProposalSectionId = (typeof proposalSections)[number]['id']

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
