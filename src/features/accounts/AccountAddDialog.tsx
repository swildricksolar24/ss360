import type { NewContact, NewFiles, NewNote, NewReferral } from '../../api/types'
import { AddContactDialog } from './AddContactDialog'
import { AddFileDialog } from './AddFileDialog'
import { AddNoteDialog } from './AddNoteDialog'
import { AddReferralDialog } from './AddReferralDialog'

/** What the account's tabs can add to it. */
export type AccountAddition = 'file' | 'note' | 'contact' | 'referral'

/** Saves each kind of addition. Finishes once the account on screen has it. */
export interface AccountAdditions {
  file: (files: NewFiles) => Promise<unknown>
  note: (note: NewNote) => Promise<void>
  contact: (contact: NewContact) => Promise<void>
  referral: (referral: NewReferral) => Promise<void>
}

export interface AccountAddDialogProps {
  adding: AccountAddition
  customer: string
  takenEmails: readonly string[]
  save: AccountAdditions
  /** Called once it's saved, with a message to show. */
  onAdded: (message: string) => void
  onClose: () => void
}

/** The window behind the "Add" button of the Files, Notes, Contacts and Referrals tabs. */
export function AccountAddDialog({
  adding,
  customer,
  takenEmails,
  save,
  onAdded,
  onClose,
}: AccountAddDialogProps) {
  const common = { customer, onClose }
  switch (adding) {
    case 'file':
      return (
        <AddFileDialog
          {...common}
          onSubmit={async (files) => {
            await save.file(files)
            onAdded(files.files.length > 1 ? `${files.files.length} files added.` : 'File added.')
          }}
        />
      )
    case 'note':
      return (
        <AddNoteDialog
          onClose={onClose}
          onSubmit={async (note) => {
            await save.note(note)
            onAdded('Note added.')
          }}
        />
      )
    case 'contact':
      return (
        <AddContactDialog
          {...common}
          onSubmit={async (contact) => {
            await save.contact(contact)
            onAdded(`${contact.name} was added to contacts.`)
          }}
        />
      )
    case 'referral':
      return (
        <AddReferralDialog
          {...common}
          takenEmails={takenEmails}
          onSubmit={async (referral) => {
            await save.referral(referral)
            onAdded(`${referral.name} was added to referrals.`)
          }}
        />
      )
  }
}
