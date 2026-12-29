/** Where the sites each account last opened are kept, in this browser only. */
const key = 'ss360.recentSites'

type Recent = Record<string, string[]>

function read(): Recent {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(key) ?? '{}')
    return kept && typeof kept === 'object' ? (kept as Recent) : {}
  } catch {
    return {}
  }
}

/** Notes that the site was opened, so it heads the account's recent sites. Keeps the last ten. */
export function rememberSite(accountNumber: string, siteNumber: string) {
  if (!accountNumber || !siteNumber) return
  const all = read()
  const before = all[accountNumber] ?? []
  if (before[0] === siteNumber) return
  all[accountNumber] = [siteNumber, ...before.filter((s) => s !== siteNumber)].slice(0, 10)
  try {
    localStorage.setItem(key, JSON.stringify(all))
  } catch {
    // Private windows can refuse; the menu then falls back to the account's own order.
  }
}

/**
 * Up to `count` of the account's sites, the one on screen first, then the ones opened most recently,
 * then the rest in the account's order.
 */
export function recentSites<T extends { siteNumber: string }>(
  accountNumber: string,
  sites: readonly T[],
  current: string,
  count = 4,
): T[] {
  const opened = read()[accountNumber] ?? []
  const rank = (s: T) =>
    s.siteNumber === current ? -1 : opened.includes(s.siteNumber) ? opened.indexOf(s.siteNumber) : 100
  return [...sites]
    .map((s, i) => ({ s, i }))
    .sort((a, b) => rank(a.s) - rank(b.s) || a.i - b.i)
    .slice(0, count)
    .map(({ s }) => s)
}
