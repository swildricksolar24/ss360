import type { Meta, StoryObj } from '@storybook/react-vite'
import { proposals, sites } from '../../mocks/data/dealer'
import { DeleteSitesDialog } from './DeleteSitesDialog'

const withOrder = sites.filter((s) =>
  proposals.some((p) => p.siteNumber === s.siteNumber && p.orderStatus !== null),
)
const empty = sites.filter((s) => !proposals.some((p) => p.siteNumber === s.siteNumber))

/** Delete, from "Actions" or a row's menu on Sites. Says what else goes with the sites. */
const meta = {
  title: 'Pages/Dealer/Delete Sites',
  component: DeleteSitesDialog,
  args: { sites: withOrder.slice(0, 1), proposals, onConfirm: async () => {}, onClose: () => {} },
} satisfies Meta<typeof DeleteSitesDialog>

export default meta
type Story = StoryObj<typeof meta>

export const OneSite: Story = {}
export const WithoutProposals: Story = { args: { sites: empty.slice(0, 1) } }
export const SeveralSites: Story = { args: { sites: [...withOrder.slice(0, 2), ...empty.slice(0, 1)] } }
