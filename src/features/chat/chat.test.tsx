import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { useRef, useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Providers } from '../../app/providers'
import { teamAnswer } from '../../mocks/data/chat'
import { server } from '../../mocks/node'
import { renderRoute } from '../../test/renderRoute'
import { ChatComposer } from './ChatComposer'
import { emptyDraft } from './message'
import type { VoiceRecording } from './voice'

/** The left menu's Installer Chat button, by the rest of its name, e.g. ", 2 unread messages". */
const chatButton = (rest = '') => screen.findByRole('button', { name: `Installer Chat${rest}` })
const openChat = async () => {
  renderRoute('/orders')
  await userEvent.click(await chatButton(', 2 unread messages'))
  const chat = await screen.findByRole('dialog', { name: 'Chat' })
  await within(chat).findByRole('log')
  return chat
}
const box = () => screen.getByRole('textbox', { name: 'Message' })
const messageWith = (text: string | RegExp) =>
  within(screen.getByRole('log')).getByText(text, { selector: 'p, p *' }).closest('article')!
const choose = async (text: string | RegExp, action: string) => {
  await userEvent.click(within(messageWith(text)).getByRole('button', { name: 'Message options' }))
  await userEvent.click(await screen.findByRole('menuitem', { name: action }))
}
const failOnce = (method: 'post' | 'put' | 'delete', path: string) =>
  server.use(http[method](path, () => new HttpResponse(null, { status: 500 }), { once: true }))

// jsdom can't make addresses for files.
beforeEach(() => {
  let count = 0
  URL.createObjectURL = vi.fn(() => `blob:sample-${count++}`)
  URL.revokeObjectURL = vi.fn()
})
afterEach(() => {
  Reflect.deleteProperty(URL, 'createObjectURL')
  Reflect.deleteProperty(URL, 'revokeObjectURL')
})

describe('Chat', () => {
  it('opens at what is new, marks it read, and gives the keyboard back', async () => {
    const chat = await openChat()
    expect(within(chat).getByText('Last read')).toBeInTheDocument()
    expect(box()).toHaveFocus()
    expect(await chatButton()).toHaveAttribute('aria-expanded', 'true')
    await userEvent.keyboard('{Escape}')
    expect(chat).not.toBeInTheDocument()
    expect(await chatButton()).toHaveFocus()
  })

  it('opens from the Support panel', async () => {
    renderRoute('/orders')
    await userEvent.click(await screen.findByRole('button', { name: 'Support' }))
    await userEvent.click(await screen.findByRole('button', { name: /^Chat With Our Team/ }))
    expect(await screen.findByRole('dialog', { name: 'Chat' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Support' })).not.toBeInTheDocument()
    await screen.findByRole('log')
    expect(box()).toHaveFocus()
  })

  it('sends a message with a person and a site picked from the lists', async () => {
    await openChat()
    await userEvent.type(box(), '@le')
    expect(screen.getAllByRole('option')).toHaveLength(1)
    await userEvent.keyboard('{Enter}')
    expect(box()).toHaveValue('@Leah Quinn ')
    await userEvent.type(box(), 'see #101-0001')
    const sites = await screen.findByRole('group', { name: 'Sites' })
    await userEvent.click(within(sites).getByRole('option', { name: /^Site #101-0001-01/ }))
    await userEvent.type(box(), 'today{Enter}')
    expect(box()).toHaveValue('')
    const link = await screen.findByRole('link', { name: 'Site #101-0001-01' })
    expect(link).toHaveAttribute('href', expect.stringContaining('?site=101-0001-01'))
    expect(await within(screen.getByRole('log')).findByText(/^(Sent|Seen by 2)/)).toBeInTheDocument()
  })

  it('keeps a message that did not send, to try again', async () => {
    failOnce('post', '/api/chat/messages')
    await openChat()
    await userEvent.type(box(), 'Hello{Enter}')
    expect(await screen.findByText('Not sent')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await within(screen.getByRole('log')).findByText(/^(Sent|Seen by 2)/)).toBeInTheDocument()
    expect(within(screen.getByRole('log')).getAllByText('Hello')).toHaveLength(1)
  })

  it('shows when the team has seen a message and writes back', async () => {
    const { typingAfter, sentAfter } = teamAnswer
    Object.assign(teamAnswer, { typingAfter: 0, sentAfter: 100 })
    try {
      await openChat()
      await userEvent.type(box(), 'Hello{Enter}')
      expect(await screen.findByText('Seen by 2 of 3')).toBeInTheDocument()
      expect(await screen.findByText(teamAnswer.text, {}, { timeout: 4000 })).toBeInTheDocument()
    } finally {
      Object.assign(teamAnswer, { typingAfter, sentAfter })
    }
  })

  it('answers, changes and deletes messages', async () => {
    await openChat()
    await choose(/^Can you send it/, 'Reply')
    expect(screen.getByText('Replying to Owen Park')).toBeInTheDocument()
    expect(box()).toHaveFocus()
    await userEvent.type(box(), 'Done{Enter}')
    await waitFor(() => expect(messageWith('Done')).toHaveTextContent('Can you send it to them today?'))
    expect(screen.queryByText('Replying to Owen Park')).not.toBeInTheDocument()

    await within(screen.getByRole('log')).findByText(/^(Sent|Seen by 2)/)
    await userEvent.type(box(), 'Half written')
    failOnce('put', '/api/chat/messages/:id')
    await choose('Done', 'Edit')
    expect(box()).toHaveValue('Done')
    await userEvent.type(box(), ' now{Enter}')
    expect(await screen.findByText(/Couldn't save the change/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(messageWith('Done now')).toHaveAccessibleName(/\(Edited\)/))
    expect(box()).toHaveValue('Half written')

    await choose('Done now', 'Delete')
    await userEvent.click(within(await screen.findByRole('dialog', { name: /^Delete/ })).getByText('Delete'))
    await waitFor(() => expect(screen.queryByText('Done now')).not.toBeInTheDocument())
    await waitFor(() => expect(box()).toHaveFocus())
  })

  it('reacts, and takes the reaction back', async () => {
    await openChat()
    const message = () => messageWith(/^Can you send it/)
    await userEvent.click(within(message()).getByRole('button', { name: 'React' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Party' }))
    const reaction = await within(message()).findByRole('button', { name: 'Party, You' })
    expect(reaction).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(reaction)
    await waitFor(() => expect(reaction).not.toBeInTheDocument())
  })

  it('stays unread when marked so', async () => {
    await openChat()
    await chatButton()
    await choose(/^The new layout/, 'Mark as Unread')
    expect(await chatButton(', 3 unread messages')).toBeInTheDocument()
    expect(messageWith(/^The new layout/).previousElementSibling).toHaveTextContent('Last read')
  })

  it('finds messages and goes to the one picked', async () => {
    const chat = await openChat()
    const search = within(chat).getByRole('searchbox', { name: 'Search chat' })
    await userEvent.type(search, 'zebra')
    expect(screen.getByText('No matching messages found')).toBeInTheDocument()
    await userEvent.clear(search)
    await userEvent.type(search, 'SURVEY')
    await userEvent.click(within(screen.getByRole('region', { name: 'Search results' })).getByRole('button'))
    expect(search).toHaveValue('')
    expect(messageWith(/When is the survey/)).toHaveFocus()
  })

  it('lists the members and everything shared', async () => {
    const chat = await openChat()
    await userEvent.click(within(chat).getByRole('button', { name: 'Details' }))
    const details = screen.getByRole('region', { name: 'Details' })
    const part = (name: string) => within(within(details).getByRole('region', { name }))
    expect(part('Chat Members').getAllByRole('listitem')).toHaveLength(4)
    expect(part('Documents').getAllByRole('link')).toHaveLength(2)
    expect(part('Links').getAllByRole('link')).toHaveLength(2)
    await userEvent.click(part('Media').getByRole('button', { name: 'View roof-street-side.svg' }))
    const picture = await screen.findByRole('dialog', { name: 'roof-street-side.svg' })
    await userEvent.click(within(picture).getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(picture).not.toBeInTheDocument())
    await userEvent.click(screen.getByRole('button', { name: 'Back to the chat' }))
    expect(box()).toHaveFocus()
  })

  it('sends files, and says which it cannot take', async () => {
    await openChat()
    const user = userEvent.setup({ applyAccept: false })
    await user.upload(screen.getByLabelText('Files'), [
      new File(['bill'], 'bill.pdf', { type: 'application/pdf' }),
      new File(['x'], 'setup.exe', { type: 'application/x-msdownload' }),
    ])
    expect(await screen.findByText(/can't take this type of file: setup.exe/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(await screen.findByRole('link', { name: /bill.pdf/ })).toHaveAttribute('download', 'bill.pdf')
  })

  it('keeps what was being written while it is closed', async () => {
    await openChat()
    await userEvent.type(box(), 'Half written')
    await userEvent.click(await chatButton())
    expect(screen.queryByRole('dialog', { name: 'Chat' })).not.toBeInTheDocument()
    await userEvent.click(await chatButton())
    await screen.findByRole('log')
    expect(box()).toHaveValue('Half written')
  })
})

describe("A site's own chat", () => {
  const menuLink = (name: string | RegExp) =>
    within(screen.getByRole('navigation', { name: 'Account' })).findByRole('link', { name })
  const pick = async (address: RegExp) => {
    await userEvent.click(screen.getByRole('combobox', { name: /^Property address/ }))
    await userEvent.click(await screen.findByRole('option', { name: address }))
  }

  it('opens from the account menu, which counts what is unread', async () => {
    const { router } = renderRoute('/accounts/C1000130/details')
    await screen.findByRole('heading', { level: 1 })
    await userEvent.click(await menuLink('Chats (1), unread message'))
    expect(router.state.location.pathname).toBe('/accounts/C1000130/chats')
    const chat = await screen.findByRole('region', { name: 'Chat' })
    expect(await within(chat).findByText('Last read')).toBeInTheDocument()
    expect(within(chat).getByText('3318 Cholla St')).toBeInTheDocument()
    expect(box()).not.toHaveFocus()
    expect(await menuLink('Chats')).toHaveAttribute('aria-current', 'page')
    // The general chat is another one.
    expect(await chatButton(', 2 unread messages')).toBeInTheDocument()
  })

  it('follows the address picker, and keeps what was being written for each site', async () => {
    renderRoute('/accounts/C1000130/chats?site=130-0030-01')
    await screen.findByRole('log')
    await userEvent.type(box(), 'About Cholla')
    await pick(/6042 Agave Trl/)
    expect(await screen.findByText('6042 Agave Trl')).toBeInTheDocument()
    await screen.findByRole('log')
    expect(box()).toHaveValue('')
    await userEvent.type(box(), 'About Agave{Enter}')
    expect(await within(screen.getByRole('log')).findByText(/^(Sent|Seen by 2)/)).toBeInTheDocument()
    await pick(/3318 Cholla St/)
    await screen.findByRole('log')
    expect(box()).toHaveValue('About Cholla')
    expect(screen.queryByText('About Agave')).not.toBeInTheDocument()
  })

  it('keeps a message that did not send while another page is open', async () => {
    failOnce('post', '/api/sites/:siteNumber/chat/messages')
    renderRoute('/accounts/C1000130/chats')
    await screen.findByRole('log')
    await userEvent.type(box(), 'Hello{Enter}')
    await screen.findByText('Not sent')
    await userEvent.click(await menuLink(/^Notes/))
    expect(screen.queryByRole('log')).not.toBeInTheDocument()
    await userEvent.click(await menuLink('Chats'))
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }))
    expect(await within(screen.getByRole('log')).findByText(/^(Sent|Seen by 2)/)).toBeInTheDocument()
  })

  it('goes back to the message box from Details', async () => {
    renderRoute('/accounts/C1000130/chats')
    await screen.findByRole('log')
    await userEvent.click(screen.getByRole('button', { name: 'Details' }))
    await userEvent.click(screen.getByRole('button', { name: 'Back to the chat' }))
    expect(box()).toHaveFocus()
  })
})

describe('Voice messages', () => {
  function setUp(startVoiceRecording: () => Promise<VoiceRecording | null>) {
    const onSendVoice = vi.fn()
    const onSay = vi.fn()
    function Composer() {
      const [draft, setDraft] = useState(emptyDraft)
      return (
        <ChatComposer
          draft={draft}
          onChange={setDraft}
          people={[]}
          onSend={() => {}}
          onSendVoice={onSendVoice}
          onAddFiles={() => {}}
          onCancelEdit={() => {}}
          onSay={onSay}
          inputRef={useRef(null)}
          tools={{ startVoiceRecording, canRecordVoice: () => true }}
        />
      )
    }
    const view = render(<Composer />, { wrapper: Providers })
    return { onSendVoice, onSay, ...view }
  }
  const press = async (name: string) => userEvent.click(await screen.findByRole('button', { name }))

  it('records one to listen to, then sends it', async () => {
    const file = new File(['voice'], 'voice-message.webm', { type: 'audio/webm' })
    const { onSendVoice } = setUp(async () => ({ stop: async () => file }))
    await press('Record audio')
    await press('Stop')
    expect(await screen.findByLabelText('Your voice message')).toBeInTheDocument()
    await press('Send recording')
    expect(onSendVoice).toHaveBeenCalledWith(file)
    expect(box()).toBeInTheDocument()
  })

  it('says when the microphone is off, and lets go of it when the chat closes', async () => {
    const off = setUp(async () => null)
    await press('Record audio')
    expect(off.onSay).toHaveBeenCalledWith(expect.stringContaining('use your microphone'))
    off.unmount()

    const stop = vi.fn(async () => new File([], 'voice-message.webm'))
    const { unmount } = setUp(async () => ({ stop }))
    await press('Record audio')
    await screen.findByText('Recording…')
    unmount()
    expect(stop).toHaveBeenCalled()
  })
})
