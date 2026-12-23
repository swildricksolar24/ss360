import type { Meta, StoryObj } from '@storybook/react-vite'
import { sites } from '../../mocks/data/dealer'
import { SiteStatusDialog } from './SiteStatusDialog'

/** Update Site Status, from the row menu on Sites. */
const meta = {
  title: 'Pages/Order Processor Admin/Update Site Status',
  component: SiteStatusDialog,
  args: { site: sites[0], onSave: async () => {}, onClose: () => {} },
} satisfies Meta<typeof SiteStatusDialog>

export default meta
export const Default: StoryObj<typeof meta> = {}
