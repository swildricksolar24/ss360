import type { Meta, StoryObj } from '@storybook/react-vite'
import type { UseQueryResult } from '@tanstack/react-query'
import { userEvent, within } from 'storybook/test'
import type { DesignRequestDetail, DesignRequestStatus } from '../../api/types'
import { dealershipOf } from '../../mocks/data/dealerships'
import { designRequests } from '../../mocks/data/designRequests'
import { every } from '../../mocks/data/everyDealer'
import { withRouter } from '../../test/withRouter'
import { DesignRequestWindow } from './DesignRequestWindow'

function sample(status: DesignRequestStatus) {
  const kept = designRequests().find((r) => r.request.status === status)!
  const site = every.sites.find((s) => s.siteNumber === kept.form.siteNumber)!
  const { company, drm } = dealershipOf(site.accountNumber)
  const data: DesignRequestDetail = {
    ...kept,
    site,
    account: every.accounts.find((a) => a.accountNumber === site.accountNumber)!,
    dealer: company,
    drm,
    rep: every.users.find((u) => u.name === kept.request.accountRep) ?? null,
  }
  return {
    requestNumber: kept.request.requestNumber,
    query: { data, isPending: false, isLoadingError: false } as UseQueryResult<DesignRequestDetail>,
  }
}

/** What a dealer asked the design team for, and its history. Sample data is made up. */
const meta = {
  title: 'Pages/Order Processor Admin/Design Request',
  component: DesignRequestWindow,
  args: { ...sample('New'), onStart: () => {}, onCancelRequest: () => {}, onClose: () => {} },
  decorators: [withRouter('/requests')],
} satisfies Meta<typeof DesignRequestWindow>

export default meta
type Story = StoryObj<typeof meta>

export const New: Story = {}
export const Completed: Story = { args: sample('Completed') }
export const History: Story = {
  args: sample('Completed'),
  play: async () => {
    await userEvent.click(await within(document.body).findByRole('tab', { name: 'History' }))
  },
}
