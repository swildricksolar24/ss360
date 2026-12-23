import type { Meta, StoryObj } from '@storybook/react-vite'
import { sites } from '../../mocks/data/dealer'
import { every } from '../../mocks/data/everyDealer'
import { withRouter } from '../../test/withRouter'
import { SitesView } from './SitesView'

/** Sites list (live: /siteList). Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Sites',
  component: SitesView,
  args: { sites: sites },
  decorators: [withRouter('/sites')],
} satisfies Meta<typeof SitesView>

export default meta
export const Default: StoryObj<typeof meta> = {}
/** Order Processor Admin: every dealer's sites, with a menu on each row. */
export const ForTheOffice: StoryObj<typeof meta> = {
  args: { sites: every.sites, office: { updateStatus: () => {}, remove: () => {} } },
}
