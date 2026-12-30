import type { Meta, StoryObj } from '@storybook/react-vite'
import { BackfeedDialog } from './BackfeedDialog'

/** Whether the main panel can take the inverter's breaker (live: Backfeed Breaker). */
const meta = {
  title: 'Pages/Dealer/Account/Backfeed Breaker Window',
  component: BackfeedDialog,
  args: {
    panel: { serviceRating: 200, mainBreaker: 200, busbarRating: 200 },
    work: [],
    powerOutput: 60,
    onSave: () => {},
    onClose: () => {},
  },
} satisfies Meta<typeof BackfeedDialog>

export default meta
type Story = StoryObj<typeof meta>

export const TooSmall: Story = {}
/** A supply side tap doesn't go through the panel's busbar. */
export const WithATap: Story = { args: { work: [{ maxBackfeed: 200 }] } }
