import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, userEvent, within } from 'storybook/test'
import { accountDetail, accounts, proposals } from '../../mocks/data/dealer'
import { detailsFromSite } from '../../mocks/data/projectDetails'
import { proposalCatalog } from '../../mocks/data/proposalCatalog'
import { dealerInfo, standardSystemSettings, systemChoices, systemSettings } from '../../mocks/data/settings'
import { withLeaveRouter } from '../../test/withRouter'
import { NewProposalView } from './NewProposalView'

const { account, sites } = accountDetail(accounts[0].accountNumber)!
const setup = {
  catalog: proposalCatalog,
  system: { saved: systemSettings, standard: standardSystemSettings, choices: systemChoices },
  dealer: dealerInfo,
  details: { ...detailsFromSite(sites[0]), installType: 'Concrete Tile' },
}

/**
 * A new proposal for one site (live: /manageSalesProposal/…/proposal/new). Opens from "Add Proposal" on
 * the account page. Equipment, prices and estimates are made up.
 */
const meta = {
  title: 'Pages/Dealer/Account/New Proposal',
  component: NewProposalView,
  parameters: { layout: 'fullscreen' },
  args: {
    account,
    site: sites[0],
    setup,
    backTo: '/',
    onSave: async () => proposals[0],
    onDesignRequest: async () => {},
    onSurveyRequest: async () => {},
    onGenerate: async () => {},
  },
  decorators: [withLeaveRouter],
} satisfies Meta<typeof NewProposalView>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
/** For a system that is already there: no panels or inverter. */
export const AddOn: Story = { args: { startKind: 'addOn' } }
export const WithPanels: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Add Array' }))
    await userEvent.type(screen.getByRole('textbox', { name: /^Qty/ }), '20')
    // The build is a card in the page here, and folded on small screens.
    const expand = screen.queryByRole('button', { name: 'Expand Your Build' })
    if (expand) await userEvent.click(expand)
    await expect(
      within(screen.getByLabelText('Panels + Inverters in this build')).getByText('8.2 kW'),
    ).toBeInTheDocument()
  },
}
/** Ticking items and how many of each. */
export const Catalog: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Modify: Adders' }))
    await expect(await screen.findByRole('dialog', { name: 'Adders' })).toBeInTheDocument()
  },
}
/** The same picker as a table, on one group. */
export const CatalogTable: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Modify: Adders' }))
    const picker = within(await screen.findByRole('dialog', { name: 'Adders' }))
    await userEvent.click(picker.getByRole('button', { name: /^Control/ }))
    await userEvent.click(picker.getByRole('button', { name: 'Table' }))
    await expect(picker.getByRole('table', { name: 'Control' })).toBeInTheDocument()
    // Not kept for the next story.
    localStorage.removeItem('ss360.view.catalog')
  },
}
/** With a starred item, and only the favorites showing. */
export const CatalogFavorites: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Modify: Adders' }))
    const picker = within(await screen.findByRole('dialog', { name: 'Adders' }))
    await userEvent.click(picker.getByRole('button', { name: 'Favorite: Critter guard (sample)' }))
    await userEvent.click(picker.getByRole('button', { name: /^Favorites/ }))
    await expect(picker.getByRole('checkbox', { name: /Critter guard/ })).toBeInTheDocument()
    // Not kept for the next story.
    localStorage.removeItem('ss360.favorites.adders')
  },
}
/** The whole catalog in one table. */
export const CatalogUngrouped: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Modify: Adders' }))
    const picker = within(await screen.findByRole('dialog', { name: 'Adders' }))
    await userEvent.click(picker.getByRole('switch', { name: 'By Group' }))
    await userEvent.click(picker.getByRole('button', { name: 'Table' }))
    await expect(picker.getByRole('table', { name: 'Adders' })).toBeInTheDocument()
    localStorage.removeItem('ss360.view.catalog')
    localStorage.removeItem('ss360.view.catalogGroups')
  },
}
/** Every array on one line. */
export const ArraysTable: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Add Array' }))
    const views = within(screen.getByRole('group', { name: 'Show arrays as' }))
    await userEvent.click(views.getByRole('button', { name: 'Table' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Qty of Array 1' }), '20')
    await expect(screen.getByRole('table', { name: 'Arrays' })).toBeInTheDocument()
    localStorage.removeItem('ss360.view.arrays')
  },
}
export const Errors: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: /^Type: / }))
    await userEvent.click(await screen.findByRole('button', { name: 'Service' }))
    await screen.findByRole('radio', { name: /^Existing/ })
    await userEvent.click(screen.getByRole('button', { name: 'Add Array' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save Proposal' }))
    await expect(await screen.findByText('Enter how many panels')).toBeInTheDocument()
  },
}
/** Anything but the standard warranty asks for how many years. */
export const ExtendedWarranty: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('combobox', { name: /^Type of Roof Penetration/ }))
    await userEvent.click(await screen.findByRole('option', { name: 'Extended' }))
    await expect(
      await screen.findByRole('combobox', { name: /^Years of Roof Penetration/ }),
    ).toHaveTextContent('10 years')
  },
}
/** What changes the price, each added with its own button. */
export const Priced: Story = {
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Add Allowance' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add Down Payment' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add Rebate' }))
    await expect(await screen.findByRole('table', { name: 'Allowances + Rebates' })).toBeInTheDocument()
  },
}
/** Settings → System → "Hide All Equipment Costs from User" is on. */
export const CostsHidden: Story = {
  args: {
    setup: {
      ...setup,
      system: {
        ...setup.system,
        saved: {
          ...systemSettings,
          own: {
            residential: { ...systemSettings.own.residential, hideCosts: true },
            commercial: { ...systemSettings.own.commercial, hideCosts: true },
          },
        },
      },
    },
  },
}
export const SaveFailed: Story = {
  args: { onSave: () => Promise.reject(new Error('offline')) },
  play: async () => {
    // Save shows once something is changed.
    await userEvent.click(await screen.findByRole('button', { name: 'Add Down Payment' }))
    await userEvent.type(await screen.findByRole('textbox', { name: 'Amount of Down Payment' }), '900')
    await userEvent.click(await screen.findByRole('button', { name: 'Save Proposal' }))
    await expect(await screen.findByText(/Couldn't save the proposal/)).toBeInTheDocument()
  },
}
