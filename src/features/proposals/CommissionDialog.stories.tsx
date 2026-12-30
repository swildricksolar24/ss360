import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { CommissionDialog } from './CommissionDialog'

/** Opens from the dollar sign at the top of Your Build, on a proposal's page. */
const meta = {
  title: 'Pages/Dealer/Account/Commission Window',
  component: CommissionDialog,
  args: {
    value: { perWatt: '0.5', lumpSum: '' },
    totals: { baseCost: 15550, extraCost: 450, kw: 8.2 },
    hasSystem: true,
    costs: { shown: true, onShow: fn() },
    onSave: fn(),
    onClose: fn(),
  },
} satisfies Meta<typeof CommissionDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const NoPanelsYet: Story = {
  args: { value: { perWatt: '', lumpSum: '' }, totals: { baseCost: 350, extraCost: 0, kw: 0 } },
}
/** Nothing goes per watt: it has no panels. */
export const AddOn: Story = {
  args: {
    value: { perWatt: '', lumpSum: '1500' },
    totals: { baseCost: 6600, extraCost: 0, kw: 0 },
    hasSystem: false,
  },
}
export const CostsHidden: Story = { args: { costs: { shown: false, onShow: fn() } } }
/** Settings → System → "Hide All Equipment Costs from User" is on. */
export const DealerHidesCosts: Story = { args: { costs: undefined } }
/** Once a plan is accepted. */
export const ToRead: Story = { args: { onSave: undefined } }
