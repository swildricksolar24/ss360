import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect, screen } from 'storybook/test'
import type { Proposal, SavedProposal } from '../../api/types'
import { proposals } from '../../mocks/data/dealer'
import { findProposal } from '../../mocks/data/proposalStore'
import { savedSample } from '../../test/savedSample'
import { withLeaveRouter } from '../../test/withRouter'
import { LinkFilesDialog } from './LinkFilesDialog'
import { OrderSteps } from './OrderSteps'
import { SubmitOrderDialog } from './SubmitOrderDialog'
import { useProposalFiles } from './useProposalFiles'

const sample = (test: (p: Proposal) => boolean) =>
  savedSample(findProposal(proposals.find(test)!.proposalNumber)!)
const waiting = sample((p) => p.orderStatus === 'Pending Submission')
const file = (id: string, name: string, type: 'Utility' | 'Other') => ({
  id,
  name,
  type,
  siteNumber: waiting.proposal.siteNumber,
  date: '2026-12-10T17:00:00Z',
})
const bill = file('1', 'utility-bill-october.pdf', 'Utility')
const photos = file('2', 'roof-photos.zip', 'Other')
const nothing = async () => {}

function Steps({ saved, readOnly = false }: { saved: SavedProposal; readOnly?: boolean }) {
  const [draft, setDraft] = useState('')
  const files = useProposalFiles(
    { ...saved, customer: 'Jordan Ellis', onAdd: nothing, onLink: nothing },
    { quiet: true },
  )
  return (
    <>
      <OrderSteps
        saved={saved}
        readOnly={readOnly}
        fileButtons={files.buttons}
        onUploadBill={files.addBill}
        noteDraft={draft}
        onNoteDraft={setDraft}
        onAddNote={readOnly ? undefined : nothing}
        onPreview={() => {}}
        onSend={() => {}}
        onSubmit={() => {}}
      />
      {files.windows}
    </>
  )
}

/** The way from an accepted proposal to a submitted order. It can be submitted at any step. */
const meta = {
  title: 'Pages/Dealer/Account/Order Steps',
  component: Steps,
  args: { saved: { ...waiting, files: [], siteFiles: [bill, photos] } },
  decorators: [withLeaveRouter],
} satisfies Meta<typeof Steps>

export default meta
type Story = StoryObj<typeof meta>

/** Nothing sent and no files. It can be submitted all the same. */
export const NothingYet: Story = {
  play: async () => {
    await expect(await screen.findByRole('button', { name: 'Submit Order' })).toBeEnabled()
  },
}
/** The site's utility bill is on the order by itself. */
export const WithFilesAndNotes: Story = {
  args: {
    saved: {
      ...waiting,
      files: [bill, photos],
      siteFiles: [bill, photos],
      orderNotes: [
        {
          id: '1',
          note: 'The gate opens at 7. Please call first.',
          by: 'Casey Nolan',
          on: '2026-12-11T17:00:00Z',
        },
      ],
    },
  },
}
/** A purchase doesn't have the financing statement. */
export const Purchase: Story = {
  args: {
    saved: { ...waiting, plans: waiting.plans.map((p) => ({ ...p, termMonths: null, apr: null })) },
  },
}
export const WithTheOffice: Story = {
  args: { saved: sample((p) => p.orderStatus === 'Under Review'), readOnly: true },
}
export const LinkingFiles: Story = {
  render: () => (
    <LinkFilesDialog siteFiles={[bill, photos]} linked={[bill]} onSave={nothing} onClose={() => {}} />
  ),
}
/** What approval takes, with one button that agrees to it and submits. */
export const Submitting: Story = {
  render: ({ saved }) => <SubmitOrderDialog saved={saved} onSubmit={nothing} onClose={() => {}} />,
}
