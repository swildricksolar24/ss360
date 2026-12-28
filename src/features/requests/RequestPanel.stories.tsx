import type { Meta, StoryObj } from '@storybook/react-vite'
import type { UseQueryResult } from '@tanstack/react-query'
import type { DesignRequestDetail, DesignRequestStatus } from '../../api/types'
import { dealershipOf } from '../../mocks/data/dealerships'
import { designRequests } from '../../mocks/data/designRequests'
import { every } from '../../mocks/data/everyDealer'
import { withRouter } from '../../test/withRouter'
import { RequestPanel } from './RequestPanel'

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
    rep: null,
  }
  return {
    requestNumber: kept.request.requestNumber,
    query: { data, isPending: false, isLoadingError: false } as UseQueryResult<DesignRequestDetail>,
  }
}

/** One of a dealer's requests, sliding in over their Requests list. Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Requests/Request Panel',
  component: RequestPanel,
  args: { ...sample('In Progress'), onClose: () => {} },
  decorators: [withRouter('/requests')],
} satisfies Meta<typeof RequestPanel>

export default meta
type Story = StoryObj<typeof meta>

export const InProgress: Story = {}
/** Designed: a way to the proposal too. */
export const Completed: Story = { args: sample('Completed') }
