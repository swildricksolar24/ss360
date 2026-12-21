import type { Meta, StoryObj } from '@storybook/react-vite'
import { salesReport } from '../../mocks/data/dealer'
import { withRouter } from '../../test/withRouter'
import { ReportsView } from './ReportsView'

/** Generate Sales Report, monthly or annually (live: /reports). Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Reports',
  component: ReportsView,
  args: { rows: salesReport },
  decorators: [withRouter('/reports')],
} satisfies Meta<typeof ReportsView>

export default meta
export const Default: StoryObj<typeof meta> = {}
