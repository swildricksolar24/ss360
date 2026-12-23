import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent } from 'storybook/test'
import { ReportIssue } from './ReportIssue'

/** A gray square stands in for the page. */
const picture = new File(
  [
    '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="gray"/></svg>',
  ],
  'screenshot.png',
  { type: 'image/svg+xml' },
)
const tools = {
  takeScreenshot: async () => picture,
  startRecording: async () => ({ stop: () => {}, finished: new Promise<File>(() => {}) }),
  canRecordScreen: () => true,
}

/** Report a problem, with a screenshot or recording of the page. */
const meta = {
  title: 'Layout/Support/ReportIssue',
  component: ReportIssue,
  args: { page: '/orders', onSend: async () => {}, onClose: fn(), tools },
} satisfies Meta<typeof ReportIssue>

export default meta
type Story = StoryObj<typeof meta>

const press = async (name: string) => userEvent.click(await screen.findByRole('button', { name }))

export const Empty: Story = {}
export const MissingIssue: Story = {
  play: async () => {
    await press('Send Report')
    await expect(await screen.findByText('Describe the issue')).toBeInTheDocument()
  },
}
export const WithScreenshot: Story = {
  play: async () => {
    await press('Take Screenshot')
    await expect(await screen.findByRole('region', { name: 'Screenshot' })).toBeInTheDocument()
  },
}
/** The form steps aside until the recording is stopped. */
export const Recording: Story = {
  play: async () => {
    await press('Record Screen')
    await expect(await screen.findByRole('button', { name: 'Stop Screen Recording' })).toHaveFocus()
  },
}
/** Phones and some browsers. */
export const CannotRecord: Story = { args: { tools: { ...tools, canRecordScreen: () => false } } }
