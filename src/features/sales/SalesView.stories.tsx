import type { Meta, StoryObj } from '@storybook/react-vite'
import { sales } from '../../mocks/data/dealer'
import { withRouter } from '../../test/withRouter'
import { SalesView } from './SalesView'

/** Commissions: totals, summary and entries (live: /commissionList). Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Sales',
  component: SalesView,
  args: { data: sales },
  decorators: [withRouter('/sales')],
} satisfies Meta<typeof SalesView>

export default meta
export const Default: StoryObj<typeof meta> = {}
