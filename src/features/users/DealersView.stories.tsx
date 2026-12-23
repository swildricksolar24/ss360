import type { Meta, StoryObj } from '@storybook/react-vite'
import { dealershipOfUser } from '../../mocks/data/dealerships'
import { every } from '../../mocks/data/everyDealer'
import { withRouter } from '../../test/withRouter'
import { DealersView } from './DealersView'

const everyone = every.users.map((u) => ({
  ...u,
  dealerId: dealershipOfUser(u.id).id,
  company: dealershipOfUser(u.id).company,
}))
const dealers = everyone.filter((u) => u.role === 'Dealer' || u.role === 'Dealer Manager')

/** Everyone who runs a dealership (live: /users). Sample data is made up. */
const meta = {
  title: 'Pages/Order Processor Admin/Users',
  component: DealersView,
  args: { dealers, office: { setStatus: () => {}, resetPassword: () => {}, loginAs: () => {} } },
  decorators: [withRouter('/users')],
} satisfies Meta<typeof DealersView>

export default meta
export const Default: StoryObj<typeof meta> = {}
/** DRM: their dealers' teams as well, who have no details to open. */
export const ForTheDrm: StoryObj<typeof meta> = {
  args: { dealers: everyone.filter((u) => u.dealerId === 'D1002') },
}
