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
      panels: { name: 'Hyundai 410 W (sample)', qty: 20 },
      inverter: 'Tesla 7.6 kW (sample)',
      arrays: [{ number: 1, qty: 20, installType: 'Concrete Tile', azimuth: 180, pitch: 20 }],
      items: {
        batteries: [{ name: 'Home battery, 10 kWh (sample)', qty: 1 }],
        adders: [{ name: 'Consumption monitor (sample)', qty: 1 }],
        mainService: [],
      },
      kw: 8.2,
      productionKwh: 13530,
      usageKwh: 12000,
    },
    designStatus: 'Completed',
    onDownloadDesign: fn(),
    generate: { onGenerate: fn(), busy: false, note: 'Saves the proposal first.' },
  },
} satisfies Meta<typeof BuildPanel>

export default meta
type Story = StoryObj<typeof meta>

export const Filled: Story = {}
export const Empty: Story = {
  args: {
    build: {
      panels: null,
      inverter: null,
      arrays: [],
      items: { batteries: [], adders: [], mainService: [] },
      kw: 0,
      productionKwh: 0,
      usageKwh: 12000,
    },
    designStatus: undefined,
    generate: { onGenerate: fn(), busy: false, disabledReason: 'Add equipment first.' },
  },
}
