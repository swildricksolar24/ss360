import { useColorScheme } from '@mui/material/styles'

/** The scheme actually on screen: the saved choice, or the system setting when none is saved. */
export function useResolvedMode(): 'light' | 'dark' {
  const { mode, systemMode } = useColorScheme()
  const resolved = mode === 'system' ? systemMode : mode
  return resolved === 'dark' ? 'dark' : 'light'
}
