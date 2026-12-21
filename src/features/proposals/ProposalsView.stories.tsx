import type { Meta, StoryObj } from '@storybook/react-vite'
import { proposals } from '../../mocks/data/dealer'
import { withRouter } from '../../test/withRouter'
import { ProposalsView } from './ProposalsView'

/** Proposals list with status and date filters (live: /proposalList). Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Proposals',
  component: ProposalsView,
  args: { proposals: proposals },
  decorators: [withRouter('/proposals')],
} satisfies Meta<typeof ProposalsView>

export default meta
export const Default: StoryObj<typeof meta> = {}
