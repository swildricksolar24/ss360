import type { Meta, StoryObj } from '@storybook/react-vite'
import { accountDetail } from '../../mocks/data/dealer'
import { withRouter } from '../../test/withRouter'
import { NoteViewer } from './NoteViewer'

const { notes, account } = accountDetail('C1000130')!

/** A note from an account's Notes table, in its own window. Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Account/Note',
  component: NoteViewer,
  args: {
    notes,
    openId: notes[0].id,
    onOpen: () => {},
    accountNumber: account.accountNumber,
    actions: { change: async () => {}, remove: async () => {} },
  },
  decorators: [withRouter('/accounts')],
} satisfies Meta<typeof NoteViewer>

export default meta
type Story = StoryObj<typeof meta>

/** Someone else's note: it can be read and stepped through, not changed. */
export const SomeoneElses: Story = {}
