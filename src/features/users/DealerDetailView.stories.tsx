import type { Meta, StoryObj } from '@storybook/react-vite'
import { companyInfo } from '../../mocks/data/companyInfo'
import { dealershipOfUser } from '../../mocks/data/dealerships'
import { every } from '../../mocks/data/everyDealer'
import { withRouter } from '../../test/withRouter'
import { DealerDetailView } from './DealerDetailView'

function sample(status: string) {
  const user = every.users.find((u) => u.role === 'Dealer' && u.status === status)!
  const { id, company } = dealershipOfUser(user.id)
  return { dealer: { ...user, dealerId: id, company }, company: companyInfo(user) }
}

/** One dealer and what their company gave when it signed up. All made up. */
const meta = {
  title: 'Pages/Order Processor Admin/User Details',
  component: DealerDetailView,
  args: {
    detail: sample('Active'),
    office: { setStatus: () => {}, resetPassword: () => {}, loginAs: () => {} },
  },
  decorators: [withRouter('/users/U1')],
} satisfies Meta<typeof DealerDetailView>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Inactive: Story = { args: { detail: sample('Inactive') } }
