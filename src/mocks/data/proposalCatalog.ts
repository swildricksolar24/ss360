import type { CatalogItem, ProposalCatalog } from '../../api/types'
import { systemChoices } from './settings'

/** Made-up lines about some of the items, by id. */
const about: Record<string, string> = {
  b2: 'Adds storage to a home battery that is already there. It has no inverter of its own.',
  a1: 'For a battery on a wall that gets direct sun.',
  a2: 'Moves the circuits to keep on in an outage to a panel of their own.',
  a3: 'For roofs the city wants a stamped letter for.',
  a4: 'We fill in and send the application. The HOA decides.',
  a7: 'For each 10 feet beyond the first 50.',
  a8: 'Mesh around the panels that keeps birds and rodents out.',
  a9: 'For a pitch over 30 degrees.',
  m1: 'Includes the permit and the new main breaker.',
  m2: 'The utility may need several weeks for this one.',
  m3: 'A smaller main breaker leaves more room for solar. It needs a load check first.',
  m5: 'Connects before the main breaker, so the panel itself stays as it is.',
}

const item = (id: string, name: string, detail: string, price: number, group = ''): CatalogItem => ({
  id,
  name: `${name} (sample)`,
  detail,
  price,
  group,
  info: about[id],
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
    { ...item('m1', '200 AMP panel upgrade', 'Upgrade', 3000, 'Service Upgrade'), maxBackfeed: 70 },
    { ...item('m2', '400 AMP panel upgrade', 'Upgrade', 6000, 'Service Upgrade'), maxBackfeed: 80 },
    item('m6', '100 AMP sub panel', 'Sub Panel', 1200, 'Sub Panel'),
    { ...item('m3', 'Breaker derate', 'Adjustment', 300, 'Others'), maxBackfeed: 65 },
    item('m4', 'Panel relocation', 'Relocation', 2000, 'Others'),
    { ...item('m5', '200 AMP tap connection', 'Supply Side', 1000, 'Others'), maxBackfeed: 200 },
  ],
  allowances: [
    { type: 'Attic Fan', max: 1500 },
    { type: 'Energy Star HVAC', max: 10000 },
    { type: 'Insulation', max: 3000 },
    { type: 'Main Panel Upgrade', max: 4000 },
    { type: 'Pool Pump', max: 1500 },
    { type: 'Roofing', max: 15000 },
    { type: 'Smart Panel', max: 5000 },
    { type: 'Tree Trimming', max: 2000 },
  ],
  fees: [
    { name: 'Permit Fees', amount: 0 },
    { name: 'Design Fees', amount: 0 },
  ],
  rebates: [
    { code: 'SAMPLE500', amount: 500 },
    { code: 'SAMPLE1500', amount: 1500 },
  ],
}
