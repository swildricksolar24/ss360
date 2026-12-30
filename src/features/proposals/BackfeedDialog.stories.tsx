import type { Meta, StoryObj } from '@storybook/react-vite'
import { BackfeedDialog } from './BackfeedDialog'

/** Whether the main panel can take the inverter's breaker (live: the calculator beside Power Output). */
const meta = {
  title: 'Pages/Dealer/Account/Power Output Window',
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
export const NoPanelsYet: Story = { args: { powerOutput: null } }
