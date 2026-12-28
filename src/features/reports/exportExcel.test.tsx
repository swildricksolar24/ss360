import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { downloadExcel } from '../../lib/excel'
import { salesReport } from '../../mocks/data/dealer'
import { every } from '../../mocks/data/everyDealer'
import { renderRoute } from '../../test/renderRoute'
import { rememberUser } from '../auth/signedInUser'

// jsdom can't download files, so the tests read what would have been saved. The DRM's are in drm.test.tsx.
vi.mock('../../lib/excel', () => ({ downloadExcel: vi.fn(() => Promise.resolve()) }))
beforeEach(() => vi.mocked(downloadExcel).mockClear())

const inMonth = (projects: { approvedOn: string }[]) =>
  projects.filter((p) => p.approvedOn.startsWith('2026-12')).length

async function exportReport() {
  await userEvent.click(await screen.findByRole('button', { name: 'Actions' }))
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Export To Excel' }))
  await screen.findByText(/^Sales report December 2026\.xlsx downloaded with/)
  return vi.mocked(downloadExcel).mock.lastCall![1]
}

describe('Export To Excel on Reports', () => {
  it.each([
    ['a dealer', 'dana.dealer@example.com', 14, inMonth(salesReport.projects)],
    ['the office', 'olive.porter@example.com', 8, inMonth(every.projects)],
  ])("saves %s's own columns and projects", async (_, email, columns, rows) => {
    rememberUser(email)
    renderRoute('/reports')
    const sheet = await exportReport()
    expect(sheet.columns).toHaveLength(columns)
    expect(sheet.rows).toHaveLength(rows)
    expect(sheet.total?.[0]).toBe('Total')
  })

  it('saves only the dealer the office picked', async () => {
    rememberUser('olive.porter@example.com')
    renderRoute('/reports')
    await userEvent.click(await screen.findByRole('combobox', { name: 'Dealer' }))
    const [, first] = await screen.findAllByRole('option')
    const dealer = first.textContent
    await userEvent.click(first)
    const sheet = await exportReport()
    expect(sheet.rows).toHaveLength(inMonth(every.projects.filter((p) => p.dealer === dealer)))
  })
})
