import type { Meta, StoryObj } from '@storybook/react-vite'
import { every } from '../../mocks/data/everyDealer'
import { officeStub, proposalOfficeStub } from '../../test/officeStubs'
import { withRouter } from '../../test/withRouter'
import { OfficeProposalsView } from './OfficeProposalsView'

/** Every dealer's proposals (live: /proposals). Sample data is made up. */
const meta = {
  title: 'Pages/Order Processor Admin/Proposals',
  component: OfficeProposalsView,
  args: {
    proposals: every.proposals,
    inactiveAccounts: new Set(
      every.accounts.filter((a) => a.status === 'Inactive').map((a) => a.accountNumber),
    ),
    office: officeStub,
    proposalOffice: proposalOfficeStub,
  },
  decorators: [withRouter('/proposals')],
} satisfies Meta<typeof OfficeProposalsView>

export default meta
export const Default: StoryObj<typeof meta> = {}
/** DRM: only History works in the row menu. */
export const ForTheDrm: StoryObj<typeof meta> = { args: { readOnly: true } }
