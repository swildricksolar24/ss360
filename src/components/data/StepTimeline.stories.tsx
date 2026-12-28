import type { Meta, StoryObj } from '@storybook/react-vite'
import { StepTimeline } from './StepTimeline'

/** Where something stands, step by step: an order's four phases on its Project Management tab. */
const meta = {
  title: 'Data/StepTimeline',
  component: StepTimeline,
  args: {
    label: 'Order progress',
    steps: [
      { title: 'Verification', meta: '4 of 4 done', state: 'done' },
      { title: 'Approvals', meta: '2 of 5 done', state: 'current' },
      { title: 'Installation', meta: '0 of 3 done', state: 'upcoming' },
      { title: 'Completion', meta: '0 of 5 done', state: 'upcoming' },
    ],
  },
} satisfies Meta<typeof StepTimeline>

export default meta
type Story = StoryObj<typeof meta>

export const UnderWay: Story = {}
export const NotStarted: Story = {
  args: {
    steps: [
      { title: 'Verification', meta: '0 of 4 done', state: 'current' },
      { title: 'Approvals', meta: '0 of 5 done', state: 'upcoming' },
      { title: 'Installation', meta: '0 of 3 done', state: 'upcoming' },
      { title: 'Completion', meta: '0 of 5 done', state: 'upcoming' },
    ],
  },
}
export const Finished: Story = {
  args: {
    steps: ['Verification', 'Approvals', 'Installation', 'Completion'].map((title) => ({
      title,
      meta: 'All done',
      state: 'done' as const,
    })),
  },
}
/** Stacked on a phone. */
export const Phone: Story = { globals: { viewport: { value: 'mobile1' } } }
