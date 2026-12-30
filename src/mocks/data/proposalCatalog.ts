import type { CatalogItem, ProposalCatalog } from '../../api/types'
import { systemChoices } from './settings'

/** Made-up lines about some of the items, by id. */
const about: Record<string, string> = {
  b1: 'Has its own inverter, so it works with or without panels.',
  b2: 'Adds storage to a home battery that is already there. It has no inverter of its own.',
  b5: 'Lighter than the 10 kWh one, for walls that hold less.',
  a1: 'For a battery that goes inside the garage, with the clearances the city asks for.',
  a2: 'Moves the circuits to keep on in an outage to a panel of their own.',
  a3: 'For a battery on a home that already has panels.',
  a7: 'For each 15 feet through the attic.',
  a8: 'Mesh around the panels that keeps birds and rodents out.',
  a14: 'Posts in front of a battery where a car could reach it.',
  a18: 'For each 10 feet of trench, filled in after.',
  a27: 'Lets a big air conditioner start on battery power.',
  a33: 'For a home the city needs a special permit for.',
  a35: 'When the main panel is on the far side of the home.',
  a38: 'Takes the panels down for a new roof and puts the same ones back.',
  a39: 'For roofs the city wants a stamped letter for.',
  a41: 'Tells the customer that plants and paving we move are not put back.',
  a43: 'Tells the customer that broken tiles are theirs to replace.',
  m1: 'Includes the permit and the new main breaker. The power lines come from a pole.',
  m2: 'The utility may need several weeks for this one.',
  m3: 'A smaller main breaker leaves more room for solar. It needs a load check first.',
  m5: 'Connects before the main breaker, so the panel itself stays as it is.',
  m7: 'Goes behind the meter, where the utility allows it.',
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
  assemblyInfo: Object.fromEntries(
    systemChoices.assemblies.map((a) => [
      a.name,
      `${a.panelMaker} panels and a ${a.inverterMaker} inverter, with racking. Max DC input 15 kW.`,
    ]),
  ),
  kwhPerKw: 1650,
  // As many of each, in the same groups, as the live portal has.
  batteries: [
    item('b4', 'Home battery, 5 kWh', 'Enphase', 4000),
    item('b3', 'Home battery, 10 kWh', 'Enphase', 11000),
    item('b5', 'Home battery, 10 kWh light', 'Enphase', 11500),
    item('b6', 'Home battery, 15 kWh AC', 'FranklinWH', 13000),
    item('b7', 'Home battery, 15 kWh DC', 'FranklinWH', 14000),
    item('b1', 'Home battery, 13 kWh', 'Tesla', 10000),
    item('b2', 'Battery expansion, 13 kWh', 'Tesla', 8000),
  ],
  adders: [
    item('a2', 'Backup panel', 'EA', 1200, 'Battery'),
    item('a3', 'Battery add-on for existing solar', 'EA', 1300, 'Battery'),
    item('a1', 'Battery in garage', 'EA', 1000, 'Battery'),
    item('a6', 'Meter collar gateway', 'EA', 1600, 'Battery'),
    item('a9', 'Backup controller upgrade', 'EA', 2200, 'Battery'),
    item('a10', 'Move 12 circuits to sub panel', 'EA', 1500, 'Battery'),
    item('a11', 'Backup gateway upgrade', 'EA', 1800, 'Battery'),
    item('a12', 'Battery inverter with controller', 'EA', 2700, 'Battery'),
    item('a13', '100 AMP sub panel circuit, 10 ft', 'FT', 1300, 'Installation'),
    item('a4', '200 AMP sub panel circuit, 10 ft', 'FT', 1800, 'Installation'),
    item('a7', 'Attic conduit run, 15 ft', 'EA', 900, 'Installation'),
    item('a14', 'Battery protection posts', 'EA', 700, 'Installation'),
    item('a15', 'Circuit relocation, up to 10', 'EA', 1600, 'Installation'),
    item('a16', 'Conduit and wire, 15 ft', 'EA', 1100, 'Installation'),
    item('a18', 'Conduit trench, 10 ft', 'EA', 2000, 'Installation'),
    item('a17', 'EV charger, brand A', 'EA', 1700, 'Installation'),
    item('a19', 'EV charger, brand B, 60 AMP circuit', 'EA', 1900, 'Installation'),
    item('a20', 'EV charger outlet', 'EA', 1200, 'Installation'),
    item('a21', 'Generator plug, 50 AMP', 'EA', 1600, 'Installation'),
    item('a22', 'Ground frame for equipment', 'EA', 1200, 'Installation'),
    item('a23', 'Inverter, 40 kW three phase', 'EA', 7500, 'Installation'),
    item('a24', 'Panel add-on', 'EA', 1000, 'Installation'),
    item('a25', 'Re-string panels', 'EA', 200, 'Installation'),
    item('a26', 'Smart panel, 40 circuits', 'EA', 5000, 'Installation'),
    item('a27', 'AC soft starter', 'EA', 900, 'Control'),
    item('a28', 'Cellular data plan', 'EA', 300, 'Control'),
    item('a5', 'Consumption monitor', 'EA', 400, 'Control'),
    item('a8', 'Critter guard', 'KW', 100, 'Control'),
    item('a29', 'Generator module', 'EA', 1100, 'Control'),
    item('a30', 'Smart circuits module', 'EA', 1000, 'Control'),
    item('a31', 'System hub', 'EA', 800, 'Control'),
    item('a32', 'Whole home surge protector', 'EA', 500, 'Control'),
    item('a34', 'Inverter in garage', 'EA', 600, 'Fees'),
    item('a33', 'Manufactured home', 'EA', 1500, 'Fees'),
    item('a35', 'Main panel in backyard', 'EA', 900, 'Fees'),
    item('a36', 'Miscellaneous', 'EA', 100, 'Fees'),
    item('a37', 'Remove old inverter or optimizer', 'EA', 250, 'Fees'),
    item('a40', 'Remove old system', 'EA', 3500, 'Fees'),
    item('a38', 'Remove and reinstall at one time', 'KW', 600, 'Fees'),
    item('a39', 'Special engineering', 'EA', 800, 'Fees'),
    item('a50', 'Under construction', 'KW', 150, 'Fees'),
    item('a41', 'Not included: landscaping', 'EA', 0, 'Exclusions'),
    item('a42', 'Not included: main panel upgrade', 'EA', 0, 'Exclusions'),
    item('a43', 'Not included: roof tile replacement', 'EA', 0, 'Exclusions'),
    item('a44', 'Not included: roof warranty', 'EA', 0, 'Exclusions'),
    item('a45', 'Not included: site grading', 'EA', 0, 'Exclusions'),
    item('a46', 'Not included: smoke alarm upgrade', 'EA', 0, 'Exclusions'),
    item('a47', 'Not included: tree and plant removal', 'EA', 0, 'Exclusions'),
    item('a48', 'Not included: trenching and backfill', 'EA', 0, 'Exclusions'),
    item('a49', 'Not included: underground conduit', 'EA', 0, 'Exclusions'),
  ],
  startingAdders: ['a5'],
  mainService: [
    { ...item('m3', 'Breaker derate', 'Adjustment', 300, 'Main Breaker Derate'), maxBackfeed: 65 },
    { ...item('m5', '200 AMP tap connection', 'Supply Side', 1000, 'Supply Side'), maxBackfeed: 200 },
    { ...item('m7', 'Meter socket adapter', 'Supply Side', 1100, 'Supply Side'), maxBackfeed: 200 },
    { ...item('m1', '200 AMP panel upgrade, overhead', 'Upgrade', 3000, 'Service Upgrade'), maxBackfeed: 70 },
    {
      ...item('m8', '200 AMP panel upgrade, underground', 'Upgrade', 3500, 'Service Upgrade'),
      maxBackfeed: 70,
    },
    {
      ...item('m9', '200 AMP service upgrade, pedestal', 'Upgrade', 5000, 'Service Upgrade'),
      maxBackfeed: 70,
    },
    { ...item('m2', '400 AMP panel upgrade, overhead', 'Upgrade', 6000, 'Service Upgrade'), maxBackfeed: 80 },
    {
      ...item('m10', '400 AMP panel upgrade, underground', 'Upgrade', 6500, 'Service Upgrade'),
      maxBackfeed: 80,
    },
    item('m6', '125 AMP sub panel', 'Sub Panel', 1200, 'Sub Panel'),
    item('m11', '200 AMP sub panel', 'Sub Panel', 1600, 'Sub Panel'),
    item('m12', 'Bus bar replacement', 'Repair', 1300, 'Others'),
    item('m13', 'Conduit repair', 'Repair', 500, 'Others'),
    item('m14', 'Conduit replacement', 'Repair', 900, 'Others'),
    item('m4', 'Panel relocation', 'Relocation', 2000, 'Others'),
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
  // As many years as live has. The prices are made up.
  warranties: {
    panel: { standardYears: 25, extended: [] },
    inverter: { standardYears: 10, extended: [] },
    battery: { standardYears: 10, extended: [{ years: 25, cost: 1900 }] },
    roof: {
      standardYears: 5,
      extended: [
        { years: 10, cost: 45 },
        { years: 20, cost: 90 },
        { years: 25, cost: 115 },
      ],
    },
    workmanship: { standardYears: 10, extended: [{ years: 25, cost: 80 }] },
    racking: { standardYears: 25, extended: [] },
  },
  rebates: [
    { code: 'SAMPLE500', amount: 500 },
    { code: 'SAMPLE1500', amount: 1500 },
  ],
}
