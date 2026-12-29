import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { accountPath, orderLinkPath, proposalPath } from '../../lib/paths'
import { accountDetail } from '../../mocks/data/dealer'
import { renderRoute } from '../../test/renderRoute'

// An account with several sites, and a proposal on one that isn't the first.
const detail = accountDetail('C1000130')!
const site = detail.sites[1].siteNumber
const proposal = detail.proposals.find((p) => p.siteNumber === site)!
const order = detail.orders.find((o) => o.siteNumber === site)!

const accountCrumb = async () =>
  within(await screen.findByRole('navigation', { name: 'Breadcrumb' })).findByRole('link', {
    name: detail.account.name,
  })

describe('Inside a site', () => {
  it("goes back from a proposal to the proposal's own site", async () => {
    renderRoute(proposalPath(proposal))
    expect(await accountCrumb()).toHaveAttribute(
      'href',
      accountPath(detail.account.accountNumber, 'proposals', site),
    )
  })

  it("goes back from an order to the order's own site", async () => {
    renderRoute(orderLinkPath(order, 'overview'))
    expect(await accountCrumb()).toHaveAttribute(
      'href',
      accountPath(detail.account.accountNumber, 'details', site),
    )
  })
})
