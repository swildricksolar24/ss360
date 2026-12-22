import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect, userEvent, within } from 'storybook/test'
import { AttachmentDropzone, type AttachedFile, type AttachmentDropzoneProps } from './AttachmentDropzone'

function Controlled(props: AttachmentDropzoneProps) {
  const [files, setFiles] = useState<AttachedFile[]>([...props.files])
  return <AttachmentDropzone {...props} files={files} onChange={setFiles} />
}

const meta = {
  title: 'Form/AttachmentDropzone',
  component: AttachmentDropzone,
  args: {
    label: 'Files',
    files: [],
    onChange: () => {},
    helperText: 'JPG, PNG, PDF or Word. Up to 10 files, 25 MB each.',
    maxFiles: 10,
    maxSizeMb: 25,
  },
  render: (args) => (
    <div style={{ maxWidth: 640 }}>
      <Controlled {...args} />
    </div>
  ),
} satisfies Meta<typeof AttachmentDropzone>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const WithFiles: Story = {
  args: {
    files: [
      { name: 'roof-photo-south.jpg', size: 2_516_582 },
      { name: 'utility-bill-nov.pdf', size: 317_440 },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Remove roof-photo-south.jpg' }))
    await expect(canvas.queryByText('roof-photo-south.jpg')).not.toBeInTheDocument()
    await expect(canvas.getByText('utility-bill-nov.pdf')).toBeInTheDocument()
  },
}
export const Upload: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const file = new File(['sample'], 'site-plan.pdf', { type: 'application/pdf' })
    await userEvent.upload(canvas.getByLabelText('Files (optional)', { selector: 'input' }), file)
    await expect(canvas.getByText('site-plan.pdf')).toBeInTheDocument()
  },
}
export const Required: Story = { args: { required: true, error: 'Attach at least one site photo' } }
