import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, userEvent } from 'storybook/test'
import type { ReactNode } from 'react'
import { users } from '../../mocks/data/dealer'
import {
  dealerInfo,
  proposalBranding,
  roles,
  standardBranding,
  standardSystemSettings,
  systemChoices,
  systemSettings,
} from '../../mocks/data/settings'
import { withLeaveRouter } from '../../test/withRouter'
import { UsersTable } from '../users/UsersTable'
import { BrandingForm } from './BrandingForm'
import { DealerInfoForm } from './DealerInfoForm'
import { RolesTable } from './RolesTable'
import { SettingsLayout } from './SettingsLayout'
import type { SettingsTab } from './settingsTabs'
import { SystemForm } from './SystemForm'

/** The Settings page (live: /salesSettings), opened from the profile menu. Sample data is made up. */
const meta = {
  title: 'Pages/Dealer/Settings',
  component: SettingsLayout,
  parameters: { layout: 'fullscreen' },
  args: { tab: 'dealer', onTab: () => {}, children: null },
  decorators: [withLeaveRouter],
} satisfies Meta<typeof SettingsLayout>

export default meta
type Story = StoryObj<typeof meta>

const onSave = async () => {}
const on = (tab: SettingsTab, children: ReactNode): Story => ({ args: { tab, children } })

export const DealerInformation: Story = on('dealer', <DealerInfoForm info={dealerInfo} onSave={onSave} />)
/** Switches that open more fields. */
export const DealerInformationFilledIn: Story = on(
  'dealer',
  <DealerInfoForm
    info={{
      ...dealerInfo,
      ownEmail: dealerInfo.email,
      billingAddress: {
        address: '200 Example Blvd',
        unit: '',
        city: 'Tempe',
        state: 'Arizona',
        zip: '85281',
      },
    }}
    onSave={onSave}
  />,
)
export const SaveFails: Story = {
  ...on(
    'dealer',
    <DealerInfoForm
      info={dealerInfo}
      onSave={async () => {
        throw new Error('offline')
      }}
    />,
  ),
  play: async () => {
    await userEvent.type(await screen.findByRole('textbox', { name: /^Name in Proposal/ }), ' LLC')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await expect(await screen.findByText(/Couldn't save the settings/)).toBeInTheDocument()
  },
}
export const System: Story = on(
  'system',
  <SystemForm
    settings={systemSettings}
    standard={standardSystemSettings}
    choices={systemChoices}
    onSave={onSave}
  />,
)
export const Proposals: Story = on(
  'proposals',
  <BrandingForm branding={proposalBranding} standard={standardBranding} onSave={onSave} />,
)
export const Roles: Story = on('roles', <RolesTable roles={roles} />)
export const Users: Story = on('users', <UsersTable users={users} onEdit={() => {}} />)
