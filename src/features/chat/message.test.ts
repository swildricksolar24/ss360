import { describe, expect, it } from 'vitest'
import { sampleChat } from '../../mocks/data/chat'
import { fileKind, lookingFor, startsGroup, textParts, unreadMessages } from './message'

const site = { label: 'Site #101-0001-01', to: '/site' }

describe('chat messages', () => {
  it("counts only the team's messages after the last one read", () => {
    const chat = sampleChat()
    expect(unreadMessages(chat).map((m) => m.id)).toEqual(['m9', 'm10'])
    expect(unreadMessages({ ...chat, lastReadId: 'm7' }).map((m) => m.id)).toEqual(['m9', 'm10'])
    expect(unreadMessages({ ...chat, lastReadId: 'm10' })).toEqual([])
    expect(unreadMessages({ ...chat, lastReadId: null })).toHaveLength(6)
  })

  it('puts messages within five minutes under one name', () => {
    const [first] = sampleChat().messages
    const later = (ms: number) => ({
      ...first,
      sentAt: new Date(Date.parse(first.sentAt) + ms).toISOString(),
    })
    expect(startsGroup(first)).toBe(true)
    expect(startsGroup(later(300_000), first)).toBe(false)
    expect(startsGroup(later(300_001), first)).toBe(true)
    expect(startsGroup({ ...first, from: 'me' }, first)).toBe(true)
  })

  it('picks out records, people and web addresses', () => {
    const longer = { label: 'Site #101-0001-012', to: '/longer' }
    expect(
      textParts(
        '@Leah Quinn see Site #101-0001-012, https://example.com/a?b=1. @Nobody',
        [site, longer],
        ['Leah Quinn'],
      ),
    ).toEqual([
      { text: '@Leah Quinn', mention: true },
      { text: ' see ' },
      { text: 'Site #101-0001-012', to: '/longer' },
      { text: ', ' },
      { text: 'https://example.com/a?b=1', href: 'https://example.com/a?b=1' },
      { text: '. @Nobody' },
    ])
  })

  it.each([
    ['hello', null],
    ['me@example', null],
    ['@', { at: 0, kind: '@', search: '' }],
    ['ask @Leah Q', { at: 4, kind: '@', search: 'Leah Q' }],
    ['see #101', { at: 4, kind: '#', search: '101' }],
    // Already picked.
    ['see Site #101-0001-01 today', null],
    ['Site #101-0001-01 and #11', { at: 22, kind: '#', search: '11' }],
  ])('looks for what is typed in "%s"', (text, expected) => {
    expect(lookingFor(text, text.length, [site])).toEqual(expected)
  })

  it('takes the file types the live chat takes', () => {
    expect(fileKind({ name: 'roof.heic', type: 'image/heic' })).toBe('image')
    expect(fileKind({ name: 'Bill.PDF', type: '' })).toBe('document')
    expect(fileKind({ name: 'setup.exe', type: 'application/x-msdownload' })).toBeNull()
  })
})
