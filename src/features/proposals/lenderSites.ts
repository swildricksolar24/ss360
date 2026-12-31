/** The finance companies' own websites, for the ones there are plans from. */
const sites: Record<string, string> = {
  'Credit Human': 'https://www.credithuman.com',
  'Dividend Finance': 'https://www.dividendfinance.com',
  EnFin: 'https://www.enfin.com',
  LightReach: 'https://palmetto.com',
  'Solar Topps': 'https://www.solartopps.com',
  Sungage: 'https://www.sungage.com',
}
export const lenderSite = (company: string): string | undefined => sites[company]
