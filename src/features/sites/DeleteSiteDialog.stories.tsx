import type { Meta, StoryObj } from '@storybook/react-vite'
import { accountDetail, accounts, proposals, sites } from '../../mocks/data/dealer'
import { DeleteSiteDialog } from './DeleteSiteDialog'

const several = accounts.find((a) => a.siteCount === 3)!
const detail = accountDetail(several.accountNumber)!
const theirs = sites.filter((s) => s.accountNumber === several.accountNumber)
const held = (siteNumber: string) =>
  proposals.some((p) => p.siteNumber === siteNumber && (p.orderStatus || p.status === 'Accepted'))

/** Delete Site, from the site switch in the account menu. Asks for the site number before it deletes. */
const meta = {
  title: 'Pages/Dealer/Delete Site',
  component: DeleteSiteDialog,
  args: {
    site: theirs.find((s) => !held(s.siteNumber))!,
    detail,
    onConfirm: async () => {},
    onMarkLost: async () => {},
    onClose: () => {},
  },
} satisfies Meta<typeof DeleteSiteDialog>

export default meta
type Story = StoryObj<typeof meta>

export const CanBeDeleted: Story = {}
/** A site with an order or an accepted proposal stays; it can be marked Lost instead. */
export const CantBeDeleted: Story = { args: { site: theirs.find((s) => held(s.siteNumber))! } }
