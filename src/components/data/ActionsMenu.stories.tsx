import ArchitectureOutlined from '@mui/icons-material/ArchitectureOutlined'
import CreditScoreOutlined from '@mui/icons-material/CreditScoreOutlined'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, userEvent } from 'storybook/test'
import { ActionsMenu } from './ActionsMenu'

/** Things to do with one record. For the checked rows of a table, use `TableActionsMenu`. */
const meta = {
  title: 'Data/ActionsMenu',
  component: ActionsMenu,
  args: {
    label: 'More',
    actions: [
      { label: 'Request Site Survey', onSelect: () => {} },
      { label: 'Cancel Proposal', onSelect: () => {} },
    ],
  },
} satisfies Meta<typeof ActionsMenu>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Open: Story = {
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'More' }))
    await expect(await screen.findByRole('menuitem', { name: 'Cancel Proposal' })).toBeInTheDocument()
  },
}

/** Items with an icon and a line under the label, as in an account's More menu. One is switched off and says why. */
export const WithIconsAndDescriptions: Story = {
  args: {
    label: 'More',
    fullLabel: 'More for this account',
    size: 'small',
    actions: [
      {
        label: 'Design Request',
        icon: <ArchitectureOutlined fontSize="small" />,
        description: 'Add a site first.',
        disabled: true,
        onSelect: () => {},
      },
      {
        label: 'STF Credit Check',
        icon: <CreditScoreOutlined fontSize="small" />,
        description: "Check the customer's credit.",
        onSelect: () => {},
      },
    ],
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'More for this account' }))
    await expect(
      await screen.findByRole('menuitem', { name: 'STF Credit Check' }),
    ).toHaveAccessibleDescription("Check the customer's credit.")
  },
}
