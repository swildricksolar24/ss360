import type { Meta, StoryObj } from '@storybook/react-vite'
import { resources } from '../../mocks/data/dealer'
import { withRouter } from '../../test/withRouter'
import { ResourcesView } from './ResourcesView'

/** Library and Software Updates (live: /resources). Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Resources',
  component: ResourcesView,
  args: { resources: resources },
  decorators: [withRouter('/resources')],
} satisfies Meta<typeof ResourcesView>

export default meta
export const Default: StoryObj<typeof meta> = {}
