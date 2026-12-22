import type { Meta, StoryObj } from '@storybook/react-vite'
import { resources } from '../../mocks/data/dealer'
import { ResourcePreviewDialog } from './ResourcePreviewDialog'

/** Opens from a file's title or its view icon on Resources. */
const meta = {
  title: 'Pages/Dealer/Resources/Preview',
  component: ResourcePreviewDialog,
  args: { resource: resources[0], open: true, onClose: () => {}, onDownload: () => {} },
} satisfies Meta<typeof ResourcePreviewDialog>

export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
/** Videos can't be downloaded. */
export const Video: Story = { args: { resource: resources.find((r) => r.fileFormat === 'Video')! } }
