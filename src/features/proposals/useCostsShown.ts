import { useKeptChoice } from '../../lib/useKeptChoice'

/** Whether a proposal shows what its equipment costs, for when the customer can see the screen. */
export function useCostsShown() {
  const [costs, setCosts] = useKeptChoice('ss360.proposalCosts', ['shown', 'hidden'])
  return [costs === 'shown', (shown: boolean) => setCosts(shown ? 'shown' : 'hidden')] as const
}
