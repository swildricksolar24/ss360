import type { Meta, StoryObj } from '@storybook/react-vite'
import { UnsavedChangesDialog } from './UnsavedChangesDialog'

const meta = {
  title: 'Form/UnsavedChangesDialog',
  component: UnsavedChangesDialog,
  args: { open: true, onKeepEditing: () => {}, onDiscard: () => {}, onSave: () => {} },
} satisfies Meta<typeof UnsavedChangesDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Saving: Story = { args: { saving: true } }
