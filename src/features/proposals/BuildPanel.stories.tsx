import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { BuildPanel } from './BuildPanel'

/**
 * A proposal's right side panel. In the app it's beside the page and stays in view; here, and on phones,
 * it's a card in the page.
 */
const meta = {
  title: 'Pages/Dealer/Account/Build Panel',
  component: BuildPanel,
  args: {
    build: {
      hasSystem: true,
      panels: { name: 'Hyundai 410 W (sample)', qty: 20 },
      inverter: 'Tesla 7.6 kW (sample)',
      arrays: [
        { qty: 12, landscape: false },
        { qty: 8, landscape: true },
      ],
      items: {
        batteries: [{ name: 'Home battery, 10 kWh (sample)', qty: 1 }],
        adders: [{ name: 'Consumption monitor (sample)', qty: 1 }],
        mainService: [],
      },
      warranties: [{ name: 'Roof Penetration', years: 20 }],
      costs: { warranty: 738, system: 9000, batteries: 6200, adders: 350, mainService: 0 },
      kw: 8.2,
      productionKwh: 13530,
      usageKwh: 12000,
    },
    designStatus: 'Completed',
    onDesignRequest: fn(),
    fileName: '130-0030-03-01',
    designChanges: { address: '1507 Ironwood Pl, Gilbert, AZ 85234', onLocation: fn(), onImage: fn() },
    costsShown: true,
    onCommission: fn(),
    generate: { onGenerate: fn(), busy: false, state: 'ready', note: 'Saves the proposal first.' },
  },
} satisfies Meta<typeof BuildPanel>

export default meta
type Story = StoryObj<typeof meta>

export const Filled: Story = {}
/** Gray, but a click shows what is missing. */
export const FieldsMissing: Story = {
  args: {
    generate: {
      onGenerate: fn(),
      busy: false,
      state: 'missing',
      note: 'Fill in the required fields first.',
    },
  },
}
export const PlansGenerated: Story = {
  args: { generate: { onGenerate: fn(), busy: false, state: 'off', note: 'Plans are up to date.' } },
}
/** In the same place once a plan is accepted. */
export const ReadyToSubmit: Story = {
  args: { generate: undefined, submit: { label: 'Submit Order', onSubmit: fn() } },
}
export const CostsHidden: Story = { args: { costsShown: false } }
export const Empty: Story = {
  args: {
    build: {
      hasSystem: true,
      panels: null,
      inverter: null,
      arrays: [],
      items: { batteries: [], adders: [], mainService: [] },
      warranties: [],
      costs: { warranty: 0, system: 0, batteries: 0, adders: 0, mainService: 0 },
      kw: 0,
      productionKwh: 0,
      usageKwh: 12000,
    },
    designStatus: undefined,
    generate: { onGenerate: fn(), busy: false, state: 'off', note: 'Add panels first.' },
  },
}
