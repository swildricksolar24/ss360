import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Providers } from '../../app/providers'
import { server } from '../../mocks/node'
import { renderRoute } from '../../test/renderRoute'
import type { ScreenRecording } from './capture'
import { quickSupportDownload } from './quickSupport'
import { ReportIssue } from './ReportIssue'

const button = () => screen.findByRole('button', { name: 'Support' })
const openPanel = async () => {
  await userEvent.click(await button())
  return screen.findByRole('dialog', { name: 'Support' })
}
const choose = async (name: RegExp) =>
  userEvent.click(within(await openPanel()).getByRole('button', { name }))

describe('Support', () => {
  it('opens from the top bar, with the teams to call or email, and gives the keyboard back', async () => {
    renderRoute('/orders')
    const panel = await openPanel()
    const teams = await within(panel).findByRole('list', { name: 'Support teams' })
    expect(
      within(teams)
        .getAllByRole('heading')
        .map((h) => h.textContent),
    ).toEqual(['Portal Support', 'Project Support', 'Customer Support', 'Payments / Financing'])
    expect(within(teams).getByRole('link', { name: '+1 (480) 555-0110' })).toHaveAttribute(
      'href',
      'tel:+14805550110',
    )
    expect(within(teams).getByRole('link', { name: 'financing@example.com' })).toHaveAttribute(
      'href',
      'mailto:financing@example.com',
    )
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(panel).not.toBeInTheDocument())
    expect(await button()).toHaveFocus()
  })

  it('opens from the profile menu too', async () => {
    renderRoute('/orders')
    const profile = await screen.findByRole('button', { name: 'Your profile' })
    await userEvent.click(profile)
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Support' }))
    const panel = await screen.findByRole('dialog', { name: 'Support' })
    await userEvent.click(within(panel).getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(panel).not.toBeInTheDocument())
    expect(profile).toHaveFocus()
  })

  it('texts a link to the chat app, and says so when it fails', async () => {
    server.use(
      http.post('/api/support/chat-app-link', () => new HttpResponse(null, { status: 500 }), { once: true }),
    )
    renderRoute('/orders')
    const panel = await openPanel()
    const send = within(panel).getByRole('button', { name: 'Text Me the Chat App Link' })
    await userEvent.click(send)
    expect(await within(panel).findByText(/Couldn't send the link/)).toBeInTheDocument()
    await userEvent.click(send)
    expect(await screen.findByText('We texted you a link to the chat app.')).toBeInTheDocument()
    await waitFor(() => expect(panel).not.toBeInTheDocument())
  })

  it('asks for a call for remote support', async () => {
    renderRoute('/orders')
    await choose(/^Remote Support/)
    const window = await screen.findByRole('dialog', { name: 'Remote Support' })
    expect(within(window).getByRole('link', { name: 'Join Online' })).toHaveAttribute('target', '_blank')
    expect(within(window).getByRole('link', { name: 'Download' })).toHaveAttribute(
      'href',
      quickSupportDownload(navigator.userAgent),
    )
    await userEvent.click(within(window).getByRole('button', { name: 'Request a Call' }))
    expect(await screen.findByRole('dialog', { name: 'We got your request' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Done' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await button()).toHaveFocus()
  })

  it('reports an issue with the page it is on', async () => {
    let sent: unknown
    server.use(
      http.post('/api/support/issues', async ({ request }) => {
        sent = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderRoute('/orders')
    await choose(/^Report an Issue/)
    const form = await screen.findByRole('dialog', { name: 'Report an Issue' })
    await userEvent.click(within(form).getByRole('button', { name: 'Send Report' }))
    expect(within(form).getByLabelText(/^Issue/)).toHaveAccessibleDescription(/Describe the issue/)
    await userEvent.type(within(form).getByLabelText(/^Issue/), ' The table is empty ')
    await userEvent.click(within(form).getByRole('button', { name: 'Send Report' }))
    expect(await screen.findByText('Your report was sent. Thank you.')).toBeInTheDocument()
    expect(sent).toEqual({ issue: 'The table is empty', page: '/orders', screenshot: null, recording: null })
    await waitFor(async () => expect(await button()).toHaveFocus())
  })
})

describe('Report an Issue', () => {
  // jsdom can't make addresses for files.
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:sample')
    URL.revokeObjectURL = vi.fn()
  })
  afterEach(() => {
    Reflect.deleteProperty(URL, 'createObjectURL')
    Reflect.deleteProperty(URL, 'revokeObjectURL')
  })

  function setUp(startRecording: () => Promise<ScreenRecording | null> = async () => null) {
    const onSend = vi.fn(async () => {})
    const takeScreenshot = vi.fn(async () => new File(['picture'], 'screenshot.png'))
    const view = render(
      <Providers>
        <ReportIssue
          page="/sites"
          onSend={onSend}
          onClose={() => {}}
          tools={{ takeScreenshot, startRecording, canRecordScreen: () => true }}
        />
      </Providers>,
    )
    return { onSend, takeScreenshot, ...view }
  }
  const press = async (name: string) => userEvent.click(await screen.findByRole('button', { name }))

  it('steps aside for a screenshot and a recording, keeping what was typed', async () => {
    let finish = (_video: File) => {}
    const finished = new Promise<File>((resolve) => (finish = resolve))
    const { onSend } = setUp(async () => ({
      stop: () => finish(new File(['video'], 'screen-recording.webm')),
      finished,
    }))
    await userEvent.type(screen.getByLabelText(/^Issue/), 'Look at this')
    await press('Take Screenshot')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await screen.findByRole('region', { name: 'Screenshot' })).toBeInTheDocument()
    await press('Record Screen')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await press('Stop Screen Recording')
    expect(await screen.findByRole('region', { name: 'Screen Recording' })).toBeInTheDocument()
    await press('Remove screenshot')
    expect(screen.queryByRole('region', { name: 'Screenshot' })).not.toBeInTheDocument()
    await press('Send Report')
    await waitFor(() =>
      expect(onSend).toHaveBeenCalledWith({
        issue: 'Look at this',
        page: '/sites',
        screenshot: null,
        recording: { name: 'screen-recording.webm', size: 5 },
      }),
    )
  })

  it('says when a screenshot fails, and carries on when recording is turned down', async () => {
    const { takeScreenshot } = setUp()
    takeScreenshot.mockRejectedValueOnce(new Error('No picture'))
    await press('Take Screenshot')
    expect(await screen.findByText(/Couldn't take the screenshot/)).toBeInTheDocument()
    await press('Record Screen')
    await waitFor(() => expect(screen.queryByText(/Couldn't take the screenshot/)).not.toBeInTheDocument())
    expect(screen.getByRole('dialog', { name: 'Report an Issue' })).toBeInTheDocument()
  })

  it('stops recording when the page goes away', async () => {
    const stop = vi.fn()
    const { unmount } = setUp(async () => ({ stop, finished: new Promise(() => {}) }))
    await press('Record Screen')
    await screen.findByRole('button', { name: 'Stop Screen Recording' })
    unmount()
    expect(stop).toHaveBeenCalled()
  })
})

describe('quickSupportDownload', () => {
  it.each([
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'TeamViewerQS_x64.exe'],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'TeamViewerQS.dmg'],
    ['Mozilla/5.0 (X11; Linux x86_64)', 'teamviewer_qs.tar.gz'],
    ['Mozilla/5.0 (Linux; Android 16; Pixel 9)', 'play.google.com'],
    ['Mozilla/5.0 (X11; CrOS x86_64 14541.0.0)', 'play.google.com'],
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)', 'itunes.apple.com'],
    ['Something else', 'quicksupport.me'],
  ])('%s gets %s', (userAgent, address) => {
    expect(quickSupportDownload(userAgent)).toContain(address)
  })
})
