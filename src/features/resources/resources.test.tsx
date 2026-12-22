import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { downloadFile } from '../../lib/download'
import { resources } from '../../mocks/data/dealer'
import { renderRoute } from '../../test/renderRoute'

vi.mock('../../lib/download', () => ({ downloadFile: vi.fn() }))
beforeEach(() => vi.mocked(downloadFile).mockClear())

const library = resources.filter((r) => r.tab === 'Library')
const file = (format: string) => library.find((r) => r.fileFormat === format)!
const button = (name: string) => screen.getByRole('button', { name })

describe('Resources', () => {
  it('is laid out like the other lists, with counts and an Actions menu', async () => {
    renderRoute('/resources')
    const table = await screen.findByRole('table', { name: 'Library' })
    expect(within(table).getAllByRole('row')).toHaveLength(library.length + 1)
    expect(screen.getByText(`${resources.length} total`)).toBeInTheDocument()
    await userEvent.click(button('Actions'))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Manage Columns' }))
    // The view and download icons aren't a column.
    const panel = await screen.findByRole('dialog', { name: 'Manage Columns' })
    expect(within(panel).queryByText('Actions')).not.toBeInTheDocument()
  })

  it('opens a file from its title or its view icon, and downloads it from there', async () => {
    const pdf = file('PDF')
    renderRoute('/resources')
    await userEvent.click(await screen.findByRole('button', { name: pdf.title }))
    let preview = await screen.findByRole('dialog', { name: pdf.title })
    await userEvent.click(within(preview).getByRole('button', { name: 'Download' }))
    expect(vi.mocked(downloadFile).mock.calls[0][0]).toBe(`${pdf.title} (sample).txt`)
    await userEvent.click(within(preview).getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(preview).not.toBeInTheDocument())

    await userEvent.click(button(`View ${pdf.title}`))
    preview = await screen.findByRole('dialog', { name: pdf.title })
    expect(preview).toBeInTheDocument()
  })

  it('downloads from the icon and says so', async () => {
    const pdf = file('PDF')
    renderRoute('/resources')
    await userEvent.click(await screen.findByRole('button', { name: `Download ${pdf.title}` }))
    expect(downloadFile).toHaveBeenCalledTimes(1)
    expect(await screen.findByText(`${pdf.title} (sample).txt downloaded`)).toBeInTheDocument()
  })

  it('only downloads documents and spreadsheets, and only plays videos', async () => {
    renderRoute('/resources')
    await screen.findByRole('table', { name: 'Library' })
    for (const { title } of [file('Document'), file('Spreadsheet')]) {
      expect(button(`View ${title}`)).toBeDisabled()
      expect(button(`Download ${title}`)).toBeEnabled()
    }
    expect(button(`View ${file('Video').title}`)).toBeEnabled()
    expect(button(`Download ${file('Video').title}`)).toBeDisabled()
    // The title still does something for a file that can't be viewed.
    await userEvent.click(button(file('Spreadsheet').title))
    expect(downloadFile).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
