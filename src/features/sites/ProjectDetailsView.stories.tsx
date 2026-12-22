import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, userEvent } from 'storybook/test'
import { accountDetail, accounts } from '../../mocks/data/dealer'
import { areaChoices, detailsFromSite } from '../../mocks/data/projectDetails'
import { utilitiesFor } from '../../mocks/data/utilities'
import { withLeaveRouter } from '../../test/withRouter'
import { ProjectDetailsView } from './ProjectDetailsView'

const { account, sites } = accountDetail(accounts[0].accountNumber)!
const details = detailsFromSite(sites[0])

/**
 * Everything kept about one site (live: /accountSetup/:acct/site/:site/lead, the Details tab). Opens
 * from "Edit details" on the account page. Sample data is made up.
 */
const meta = {
  title: 'Pages/Dealer/Account/Project Details',
  component: ProjectDetailsView,
  parameters: { layout: 'fullscreen' },
  args: {
    customer: account.name,
    site: sites[0],
    details,
    signees: [
      { name: account.name, email: account.email, title: 'Owner' },
      { name: 'Hollis Ashford', email: 'hollis.ashford@example.com', title: null },
    ],
    backTo: '/',
    findUtilities: async ({ state, zip }) => utilitiesFor(state, zip),
    findAreaChoices: async ({ state, city }) => areaChoices(state, city),
    onSave: async () => {},
  },
  decorators: [withLeaveRouter],
} satisfies Meta<typeof ProjectDetailsView>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const FilledIn: Story = {
  args: {
    details: {
      ...details,
      siteName: 'Main house',
      county: 'Maricopa',
      utilityAccount: '000-123-4567',
      meterNumber: 'M-000123',
      desiredOffset: 100,
      installType: 'Concrete Tile',
      hasHoa: true,
      hoaCommunity: 'Juniper Flats (sample)',
      installationAgreement: { signeeEmail: account.email, autoSend: true },
      utilityPacket: { signeeEmail: account.email, autoSend: false },
    },
  },
}
/** "Detail" opens a table with a row for each month. */
export const MonthlyDetail: Story = {
  args: {
    details: {
      ...details,
      usagePeriod: 'Detail',
      usageKwh: null,
      monthlyUsage: Array.from({ length: 12 }, (_, i) => ({
        onPeak: 260 + i * 10,
        offPeak: 700 + i * 20,
        standard: null,
        bill: 140 + i * 5,
        demandKw: 6.5,
      })),
    },
  },
}
export const WithErrors: Story = {
  play: async () => {
    await userEvent.clear(await screen.findByRole('textbox', { name: /^Address/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await expect(await screen.findByText('Enter the street address')).toBeInTheDocument()
  },
}
export const SavingFailed: Story = {
  args: { onSave: () => Promise.reject(new Error('offline')) },
  play: async () => {
    await userEvent.type(await screen.findByRole('textbox', { name: /^Meter #/ }), 'M-000123')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await expect(await screen.findByText(/Couldn't save the project details/)).toBeInTheDocument()
  },
}
