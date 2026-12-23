import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, userEvent } from 'storybook/test'
import { AccountAddDialog } from './AccountAddDialog'

/** The windows behind the "Add" button on an account's Files, Notes, Contacts and Referrals tabs. */
const meta = {
  title: 'Pages/Dealer/Account/Add to an account',
  component: AccountAddDialog,
  args: {
    adding: 'file',
    customer: 'Avery Sample',
    takenEmails: ['blake.sample@example.com'],
    save: {
      file: async () => {},
      note: async () => {},
      contact: async () => {},
      referral: async () => {},
    },
    onAdded: () => {},
    onClose: () => {},
  },
} satisfies Meta<typeof AccountAddDialog>

export default meta
type Story = StoryObj<typeof meta>

const pick = async (...names: string[]) =>
  userEvent.upload(
    await screen.findByLabelText(/^Files/),
    names.map((name) => new File(['sample'], name)),
  )

export const AddFile: Story = {}
/** Files can be renamed before they are added. */
export const AddFilePicked: Story = {
  play: async () => {
    await pick('utility-bill.pdf', 'roof-photo.jpg')
    await expect(await screen.findByRole('button', { name: 'Add 2 Files' })).toBeInTheDocument()
  },
}
export const AddFileSameName: Story = {
  play: async () => {
    await pick('roof-photo.jpg', 'roof-photo.jpg')
    await userEvent.click(await screen.findByRole('button', { name: 'Add 2 Files' }))
    await expect(await screen.findByText(/^Another file has this name/)).toBeInTheDocument()
  },
}
export const AddNote: Story = { args: { adding: 'note' } }
export const AddNoteEmpty: Story = {
  args: { adding: 'note' },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Add Note' }))
    await expect(await screen.findByText('Write a note')).toBeInTheDocument()
  },
}
export const AddContact: Story = { args: { adding: 'contact' } }
/** A business asks for the company and the person's title there. */
export const AddContactBusiness: Story = {
  args: { adding: 'contact' },
  play: async () => {
    await userEvent.click(await screen.findByRole('checkbox', { name: 'This is a business account' }))
    await expect(await screen.findByRole('textbox', { name: /^Company/ })).toBeInTheDocument()
  },
}
export const AddReferral: Story = { args: { adding: 'referral' } }
/** A referral needs an email nobody else has. */
export const AddReferralEmailInUse: Story = {
  args: { adding: 'referral' },
  play: async () => {
    await userEvent.type(await screen.findByRole('textbox', { name: /^Legal Name/ }), 'Blake Sample')
    await userEvent.type(screen.getByRole('textbox', { name: /^Email/ }), 'Blake.Sample@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Add Referral' }))
    await expect(await screen.findByText(/^This email is already in use/)).toBeInTheDocument()
  },
}
