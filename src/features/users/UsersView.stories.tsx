import Button from '@mui/material/Button'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { users } from '../../mocks/data/dealer'
import { withRouter } from '../../test/withRouter'
import { UsersView } from './UsersView'

/** The dealer's team (live: /users). Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Users',
  component: UsersView,
  args: { users, onEdit: () => {}, actions: <Button variant="contained">Add User</Button> },
  decorators: [withRouter('/users')],
} satisfies Meta<typeof UsersView>

export default meta
export const Default: StoryObj<typeof meta> = {}
