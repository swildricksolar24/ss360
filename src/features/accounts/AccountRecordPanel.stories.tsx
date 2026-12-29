import type { Meta, StoryObj } from '@storybook/react-vite'
import { accountDetail, accounts } from '../../mocks/data/dealer'
import { withRouter } from '../../test/withRouter'
import { ContactPanel, FilePanel } from './AccountRecordPanel'

const { contacts, files } = accountDetail(accounts[0].accountNumber)!
const actions = { change: async () => {}, remove: async () => {} }

/**
 * A row of one of the account page's tables, opened at the side: everything kept about it, with what
 * can be done to it. Sample data is made up.
 */
const meta = {
  title: 'Pages/Dealer/Account/Record panel',
  component: ContactPanel,
  args: { record: contacts[0], onClose: () => {}, actions },
  decorators: [withRouter('/accounts')],
} satisfies Meta<typeof ContactPanel>

export default meta
type Story = StoryObj<typeof meta>

export const Contact: Story = {}
/** Without actions, as a DRM sees it: nothing to change or delete. */
export const ReadOnly: Story = { args: { actions: undefined } }
export const File: Story = {
  render: () => <FilePanel record={files[0]} onClose={() => {}} actions={actions} onDownload={() => {}} />,
}
