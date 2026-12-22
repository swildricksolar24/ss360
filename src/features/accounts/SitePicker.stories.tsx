import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { sites as allSites } from '../../mocks/data/dealer'
import { SitePicker, type SitePickerProps } from './SitePicker'

const byAccount = (accountNumber: string) => allSites.filter((s) => s.accountNumber === accountNumber)
const three = allSites.map((s) => byAccount(s.accountNumber)).find((group) => group.length > 2)!
const many = allSites.slice(0, 9)

function Demo(props: SitePickerProps) {
  const [picked, setPicked] = useState(props.picked)
  return <SitePicker {...props} picked={picked} onPick={setPicked} />
}

/**
 * The property address in the account page's top card. It switches the page between the account's
 * sites. Sample data is made up.
 */
const meta = {
  title: 'Pages/Dealer/Account/Property address',
  component: SitePicker,
  args: {
    sites: three,
    picked: three[0].siteNumber,
    onPick: () => {},
    needsYou: (site) => site === three[0].siteNumber,
  },
  render: (args) => <Demo {...args} />,
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 720 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SitePicker>

export default meta
type Story = StoryObj<typeof meta>

export const ThreeSites: Story = {}
/** One site: nothing to switch, so only the address. */
export const OneSite: Story = { args: { sites: three.slice(0, 1) } }
/** The closed dropdown says when a different site is waiting. */
export const AnotherNeedsYou: Story = { args: { picked: three[1].siteNumber } }
/** Longer lists scroll, starting at the picked site. */
export const ManySites: Story = { args: { sites: many, picked: many[7].siteNumber } }
