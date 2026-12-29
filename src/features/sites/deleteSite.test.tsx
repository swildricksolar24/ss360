import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { accounts, proposals, sites } from '../../mocks/data/dealer'
import { accountLink, siteSwitch } from '../../test/accountMenu'
import { holdDown, letGoEarly } from '../../test/hold'
import { renderRoute } from '../../test/renderRoute'

const several = accounts.find((a) => a.siteCount === 3)!
const theirs = sites.filter((s) => s.accountNumber === several.accountNumber)
const held = (siteNumber: string) =>
  proposals.some((p) => p.siteNumber === siteNumber && (p.orderStatus || p.status === 'Accepted'))
const free = theirs.find((s) => !held(s.siteNumber))!
const kept = theirs.find((s) => held(s.siteNumber))!

async function askToDelete(siteNumber: string) {
  renderRoute(`/accounts/${several.accountNumber}/details?site=${siteNumber}`)
  await screen.findByRole('form', { name: 'Project Details' })
  await userEvent.click(siteSwitch())
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Delete Site' }))
  return within(await screen.findByRole('dialog'))
}

describe('Delete Site', () => {
  it('says what goes with the site, and deletes it only once Delete Site is held down', async () => {
    const dialog = await askToDelete(free.siteNumber)
    expect(dialog.getByRole('heading', { name: `Delete Site ${free.siteNumber}?` })).toBeInTheDocument()
    expect(dialog.getByRole('list', { name: 'Deleted with the site' })).toHaveTextContent(/proposal/)
    expect(dialog.getByText("This can't be undone.")).toBeInTheDocument()
    const remove = dialog.getByRole('button', { name: 'Delete Site' })
    expect(remove).toHaveAccessibleDescription(/press and hold Delete Site until the bar fills/)
    // A click, or letting go too soon, does nothing.
    await userEvent.click(remove)
    await letGoEarly(remove)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    await holdDown(remove)
    expect(
      await screen.findByText(`Site ${free.siteNumber} deleted.`, {}, { timeout: 5000 }),
    ).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    // The account moves on to another site, and its Activity Log keeps a note of it for the whole account.
    expect(siteSwitch()).not.toHaveAccessibleName(new RegExp(free.siteNumber))
    expect(accountLink('Site List')).toHaveAccessibleName(`Site List (${theirs.length - 1})`)
    await userEvent.click(accountLink('Activity Log'))
    expect(
      await within(await screen.findByRole('table', { name: 'Activity Log' })).findByText(
        `Site ${free.siteNumber} deleted`,
      ),
    ).toBeInTheDocument()
  })

  it("won't delete a site with an order or an accepted proposal, and offers to mark it Lost", async () => {
    const dialog = await askToDelete(kept.siteNumber)
    expect(dialog.getByRole('heading', { name: "This Site Can't Be Deleted" })).toBeInTheDocument()
    expect(dialog.queryByRole('button', { name: 'Delete Site' })).not.toBeInTheDocument()
    await userEvent.click(dialog.getByRole('button', { name: 'Mark as Lost' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(siteSwitch()).toHaveAccessibleName(/, Lost/))
  })

  it('keeps Cancel a way out, without asking again', async () => {
    const dialog = await askToDelete(free.siteNumber)
    await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(siteSwitch()).toHaveAccessibleName(new RegExp(free.siteNumber))
  })
})
