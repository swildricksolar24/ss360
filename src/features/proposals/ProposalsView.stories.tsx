import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { proposals } from '../../mocks/data/dealer'
import { withRouter } from '../../test/withRouter'
import { ProposalsView } from './ProposalsView'

/** Proposals list with search, Filter and Sort over it (live: /proposalList). Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Proposals',
  component: ProposalsView,
  args: { proposals, onHide: () => {}, selected: new Set<string>(), onSelectedChange: () => {} },
  render: function Render(args) {
    const [all, setAll] = useState(args.proposals)
    const [selected, setSelected] = useState(args.selected)
    return (
      <ProposalsView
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
} satisfies Meta<typeof ProposalsView>

export default meta
export const Default: StoryObj<typeof meta> = {}
/** The bar over the list, with two proposals ticked. */
export const ActionsForSeveral: StoryObj<typeof meta> = {
  args: {
    selected: new Set(
      proposals
        .filter((p) => p.status === 'Sent')
        .slice(0, 2)
        .map((p) => p.proposalNumber),
    ),
  },
}
