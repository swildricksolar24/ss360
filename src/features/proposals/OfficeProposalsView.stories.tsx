import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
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
    onHide: () => {},
    selected: new Set<string>(),
    onSelectedChange: () => {},
  },
  render: function Render(args) {
    const [all, setAll] = useState(args.proposals)
    const [selected, setSelected] = useState(args.selected)
    return (
      <OfficeProposalsView
        {...args}
        proposals={all}
        onHide={(changed, hidden) => {
          setAll(all.map((p) => (changed.includes(p) ? { ...p, hidden } : p)))
          setSelected(new Set())
        }}
        selected={selected}
        onSelectedChange={setSelected}
      />
    )
  },
  decorators: [withRouter('/proposals')],
} satisfies Meta<typeof OfficeProposalsView>

export default meta
export const Default: StoryObj<typeof meta> = {}
/** DRM: only History works in the row menu. */
export const ForTheDrm: StoryObj<typeof meta> = { args: { readOnly: true } }
