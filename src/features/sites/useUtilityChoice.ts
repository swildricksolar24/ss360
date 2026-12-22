import { useQuery } from '@tanstack/react-query'
import type { FindUtilities } from '../../api/sites'
import type { Utility } from '../../api/types'
import { parseNumber } from '../../lib/parseNumber'

/**
 * The utilities that serve an address. The best match is picked until one is picked by hand, and
 * again if the address moves out of that one's area. A rate plan only counts while its utility is
 * the one on screen.
 */
export function useUtilityChoice(
  findUtilities: FindUtilities,
  area: { state: string; zip: string },
  picked: { utility: string; ratePlan: string },
) {
  const { state, zip } = area
  const hasArea = state !== '' && /^\d{5}$/.test(zip)
  const lookup = useQuery({
    queryKey: ['utilities', state, zip],
    queryFn: () => findUtilities({ state, zip }),
    enabled: hasArea,
  })
  const utilities = (hasArea && lookup.data) || []
  const byHand = utilities.find((u) => u.name === picked.utility)
  const utility = byHand ?? utilities[0]

  function hint() {
    if (!hasArea) return 'Enter the state and ZIP code first.'
    if (lookup.isPending) return 'Finding utilities…'
    return byHand ? undefined : "Picked from the address. Change it if it's wrong."
  }
  function error() {
    if (!hasArea) return undefined
    if (lookup.isError) return "Couldn't find utilities. Check your connection and submit to try again."
    return lookup.data?.length === 0 ? 'No utilities found here. Check the state and ZIP code.' : undefined
  }

  return {
    utilities,
    utility,
    ratePlan: utility?.ratePlans.includes(picked.ratePlan) ? picked.ratePlan : '',
    hint: hint(),
    error: error(),
    /** Looks again if the last try failed. */
    retry: () => {
      if (hasArea && lookup.isError) void lookup.refetch()
    },
  }
}
export type UtilityChoice = ReturnType<typeof useUtilityChoice>

/** Usage as typed, or estimated from the bill until something is typed (null). */
export function usageOrEstimate(typed: string | null, energyBill: string, utility: Utility | undefined) {
  if (typed !== null) return typed
  const bill = parseNumber(energyBill)
  return utility && bill ? String(Math.round(bill / utility.pricePerKwh)) : ''
}
