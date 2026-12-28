import type { Meta, StoryObj } from '@storybook/react-vite'
import { sites } from '../../mocks/data/dealer'
import { SiteStatusDialog } from './SiteStatusDialog'

/** Update Site Status, from "Actions" or a row's menu on Sites. */
const meta = {
  title: 'Pages/Dealer/Update Site Status',
  component: SiteStatusDialog,
  args: { sites: sites.slice(0, 1), onSave: async () => {}, onClose: () => {} },
} satisfies Meta<typeof SiteStatusDialog>

export default meta
type Story = StoryObj<typeof meta>

export const OneSite: Story = {}
/** Starts empty when their statuses differ. */
export const SeveralSites: Story = {
  args: { sites: [...new Map(sites.map((s) => [s.siteStatus, s])).values()] },
}
