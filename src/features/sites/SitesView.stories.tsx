import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { userEvent, within } from 'storybook/test'
import { sites } from '../../mocks/data/dealer'
import { every } from '../../mocks/data/everyDealer'
import { withRouter } from '../../test/withRouter'
import { SitesView } from './SitesView'

/** Sites list (live: /siteList). Tick several to update or delete them together. Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Sites',
  component: SitesView,
  args: {
    sites,
    editor: { updateStatus: () => {}, remove: () => {} },
    selected: new Set<string>(),
    onSelectedChange: () => {},
  },
  render: function Render(args) {
    const [selected, setSelected] = useState(args.selected)
    return <SitesView {...args} selected={selected} onSelectedChange={setSelected} />
  },
  decorators: [withRouter('/sites')],
} satisfies Meta<typeof SitesView>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
/** The "Actions" button with two sites ticked. */
export const ActionsForSeveral: Story = {
  args: { selected: new Set(sites.slice(0, 2).map((s) => s.siteNumber)) },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Actions (2)' }))
  },
}
/** Order Processor Admin: every dealer's sites, with a menu on each row. */
export const ForTheOffice: Story = { args: { sites: every.sites, forOffice: true } }
