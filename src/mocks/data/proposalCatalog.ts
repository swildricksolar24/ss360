import type { CatalogItem, ProposalCatalog } from '../../api/types'
import { systemChoices } from './settings'

const item = (id: string, name: string, detail: string, price: number, group = ''): CatalogItem => ({
  id,
  name: `${name} (sample)`,
  detail,
  price,
  group,
})

/** "Hyundai 410 W (sample)" is 410 watts; "Tesla 7.6 kW (sample)" is 7.6 kW. */
const numberBefore = (unit: string, name: string) =>
  Number(name.match(new RegExp(`([\\d.]+) ${unit}\\b`))?.[1] ?? 0)

/** Made-up equipment and prices. None of them are the portal's own. */
export const proposalCatalog: ProposalCatalog = {
  panelWatts: Object.fromEntries(
    Object.values(systemChoices.panels)
      .flat()
      .map((name) => [name, numberBefore('W', name)]),
  ),
  inverterKw: Object.fromEntries(
    Object.values(systemChoices.inverters)
      .flat()
      .map((name) => [name, numberBefore('kW', name) || null]),
  ),
  assemblyPrice: Object.fromEntries(systemChoices.assemblies.map((a, i) => [a.name, 600 + i * 25])),
  kwhPerKw: 1650,
  batteries: [
    item('b1', 'Home battery, 13 kWh', 'Tesla', 10000),
    item('b2', 'Battery expansion, 13 kWh', 'Tesla', 8000),
    item('b3', 'Home battery, 10 kWh', 'Enphase', 11000),
  ],
  adders: [
    item('a1', 'Battery shade', 'Each', 1000, 'Battery'),
    item('a2', 'Panel backup', 'Each', 1200, 'Battery'),
    item('a3', 'Engineering review', 'Each', 800, 'Fees'),
    item('a4', 'HOA application', 'Per project', 150, 'Fees'),
    item('a5', 'Consumption monitor', 'Each', 400, 'Electrical'),
    item('a6', 'EV charger outlet', 'Each', 900, 'Electrical'),
    item('a7', 'Long conduit run', 'Each', 350, 'Electrical'),
    item('a8', 'Critter guard', 'Per project', 700, 'Roof'),
    item('a9', 'Steep roof', 'Per project', 600, 'Roof'),
  ],
  startingAdders: ['a5'],
  mainService: [
    item('m1', '200 AMP panel upgrade', 'Upgrade', 3000),
    item('m2', '400 AMP panel upgrade', 'Upgrade', 6000),
    item('m3', 'Breaker derate', 'Adjustment', 300),
    item('m4', 'Panel relocation', 'Relocation', 2000),
  ],
  allowances: [
    'Attic Fan',
    'Energy Star HVAC',
    'Insulation',
    'Main Panel Upgrade',
    'Pool Pump',
    'Roofing',
    'Smart Panel',
    'Tree Trimming',
  ],
  rebates: [
    { code: 'SAMPLE500', amount: 500 },
    { code: 'SAMPLE1500', amount: 1500 },
  ],
}
