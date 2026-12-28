import type { Meta, StoryObj } from '@storybook/react-vite'
import type { Commission } from '../../api/types'
import { sales } from '../../mocks/data/dealer'
import { every } from '../../mocks/data/everyDealer'
import { withRouter } from '../../test/withRouter'
import { SalesView } from './SalesView'

const orderStatusOf = (c: Commission) =>
  every.orders.find((o) => o.proposalNumber === c.proposalNumber)?.orderStatus

/** Commissions: totals, summary and entries (live: /commissionList). Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Sales',
  component: SalesView,
  args: {
    data: { ...sales, summary: sales.summary.map((c) => ({ ...c, orderStatus: orderStatusOf(c) })) },
  },
  decorators: [withRouter('/sales')],
} satisfies Meta<typeof SalesView>

export default meta
export const Default: StoryObj<typeof meta> = {}
/** Order Processor Admin: every dealer's commissions. */
export const ForTheOffice: StoryObj<typeof meta> = {
  args: {
    data: {
      summary: every.commissions.map((c, i) => ({
        ...c,
        siteCompanyName: i % 5 ? null : 'Sample Bakery LLC',
        submittedOn: c.approvedOn,
        orderStatus: orderStatusOf(c),
      })),
      entries: every.entries,
    },
    forOffice: true,
  },
}
/** DRM: their dealers' commissions, without the two dates. */
export const ForTheDrm: StoryObj<typeof meta> = { args: { ...ForTheOffice.args, forDrm: true } }
