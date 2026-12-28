import type {
  Chat,
  ChatCampaign,
  ChatFile,
  ChatLinkSuggestion,
  ChatMessage,
  OrderStatus,
  PortalUser,
} from '../../api/types'
import { signedInUser } from '../../features/auth/signedInUser'
import { accountPath, proposalPath } from '../../lib/paths'
import { proposals, sites, today } from './dealer'
import { dealershipOfUser, isMine, isMyDealership } from './dealerships'
import { isKept } from './deletedSites'
import { every } from './everyDealer'

/**
 * A made-up conversation between the sample dealer and the Solar Topps team. The people are
 * invented. The site and proposal are the sample data's own, so their links open.
 */

const proposal = proposals.find((p) => p.status === 'Accepted') ?? proposals[0]
const site = sites.find((s) => s.siteNumber === proposal.siteNumber)!
const siteLink = {
  label: `Site #${site.siteNumber}`,
  to: accountPath(site.accountNumber, 'details', site.siteNumber),
}
const proposalLink = {
  label: `Proposal #${proposal.proposalNumber}`,
  to: proposalPath(proposal),
}

/** Drawn here, so there is no photo of anyone's real house. */
const roofPicture = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320" viewBox="0 0 480 320">
<rect width="480" height="320" fill="#cfe3ee"/><path d="M0 250h480v70H0z" fill="#9db58a"/>
<path d="M70 170h340v110H70z" fill="#efe6d6"/><path d="M40 180 120 70h240l80 110z" fill="#8a5a44"/>
<g fill="#1f3550" stroke="#dfe8ef" stroke-width="3"><path d="m140 90h60l-10 32h-66zM204 90h60v32h-62zM268 90h60l16 32h-76z"/>
<path d="M122 126h66l-10 36h-72zM202 126h62v36h-64zM268 126h78l16 36h-94z"/></g>
<path d="M215 215h50v65h-50z" fill="#7a5a48"/><path d="M110 210h60v36h-60zM310 210h60v36h-60z" fill="#b9d3e0"/></svg>`,
)}`

const at = (daysBefore: number, time: string) => {
  const date = new Date(today)
  date.setDate(date.getDate() - daysBefore)
  const [hours, minutes] = time.split(':').map(Number)
  date.setHours(hours, minutes)
  return date.toISOString()
}

/** One page that says it is a sample. */
const samplePdf = `data:application/pdf,${encodeURIComponent(`%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length 56>>stream
BT /F1 24 Tf 72 700 Td (Sample file for the prototype) Tj ET
endstream endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
trailer<</Root 1 0 R>>
%%EOF`)}`

const pdf = (name: string, size: number): ChatFile => ({
  name,
  size,
  kind: 'document',
  url: samplePdf,
})

function message(
  id: string,
  from: string,
  sentAt: string,
  text: string,
  more: Partial<ChatMessage> = {},
): ChatMessage {
  const seenBy = ['me', 'nia', 'owen', 'leah']
    .filter((member) => member !== from)
    .map((member) => ({ member, at: sentAt }))
  return { id, from, sentAt, text, files: [], links: [], reactions: [], seenBy, ...more }
}

/** A fresh copy each time, since the fake API changes it. */
export const sampleChat = (): Chat => ({
  me: 'me',
  members: [
    { id: 'me', name: 'You', role: 'Dealer', online: true },
    { id: 'nia', name: 'Nia Torres', role: 'Portal Support', online: true },
    { id: 'owen', name: 'Owen Park', role: 'Project Manager', online: true },
    { id: 'leah', name: 'Leah Quinn', role: 'Design', online: false },
  ],
  messages: [
    message('m1', 'nia', at(6, '9:02'), 'Welcome to the chat! Ask us anything about your sites here.'),
    message('m2', 'me', at(6, '9:20'), `Thanks. When is the survey for ${siteLink.label}?`, {
      links: [siteLink],
    }),
    message('m3', 'owen', at(6, '9:31'), 'Thursday morning, between 9 and 11. The crew will call first.', {
      reactions: [{ emoji: '👍', by: ['me'] }],
    }),
    message('m4', 'me', at(3, '13:12'), 'Here is the roof from the street side.', {
      files: [{ name: 'roof-street-side.svg', size: 1_240, kind: 'image', url: roofPicture }],
    }),
    message('m5', 'me', at(3, '13:14'), 'The homeowner would like the panels off the front if we can.'),
    message('m6', 'leah', at(3, '14:40'), 'Good photo. I can move most of them to the back.', {
      replyTo: 'm5',
      reactions: [{ emoji: '🔥', by: ['me', 'owen'] }],
    }),
    message('m7', 'leah', at(1, '10:05'), `The new layout is in ${proposalLink.label}.`, {
      links: [proposalLink],
      files: [pdf('Layout back roof.pdf', 842_000)],
    }),
    message('m8', 'me', at(1, '10:26'), '@Leah Quinn that looks great, thank you!', {
      reactions: [{ emoji: '❤️', by: ['leah'] }],
    }),
    message('m9', 'owen', at(0, '9:48'), 'The utility packet is ready for the homeowner to sign.', {
      files: [pdf('Utility packet.pdf', 1_310_000)],
    }),
    message('m10', 'owen', at(0, '9:49'), 'Can you send it to them today?'),
  ],
  lastReadId: 'm8',
  typing: null,
})

/**
 * A site's own conversation, about its latest order. An order that was sent back has an unread message.
 * Sites without an order haven't used theirs yet.
 */
export function sampleSiteChat(siteNumber: string): Chat {
  const empty: Chat = { ...sampleChat(), messages: [], lastReadId: null }
  const order = every.orders
    .filter((o) => o.siteNumber === siteNumber)
    .toSorted((a, b) => a.acceptedOn.localeCompare(b.acceptedOn))
    .at(-1)
  const proposal = every.proposals.find((p) => p.proposalNumber === order?.proposalNumber)
  if (!order || !proposal) return empty
  const link = { label: `Proposal #${order.proposalNumber}`, to: proposalPath(proposal) }
  const start = Math.min(Date.parse(order.submittedOn ?? order.acceptedOn), today.getTime() - 4 * hour)
  const after = (hours: number) => new Date(start + hours * hour).toISOString()
  const messages = [
    message('s1', 'me', after(0), `${link.label} is accepted. Is there anything you need from us?`, {
      links: [link],
    }),
    message('s2', 'owen', after(0.5), siteAnswer[order.orderStatus]),
  ]
  if (order.orderStatus !== 'Attention Required') {
    messages[1].reactions = [{ emoji: '👍', by: ['me'] }]
    return { ...empty, messages, lastReadId: 's2' }
  }
  messages.push(
    message('s3', 'owen', after(3), `The order for ${link.label} needs changes. Can you take a look?`, {
      links: [link],
      seenBy: [],
    }),
  )
  return { ...empty, messages, lastReadId: 's2' }
}
const hour = 3_600_000
const siteAnswer: Record<OrderStatus, string> = {
  'Pending Submission': 'Send us the order once both agreements are signed, and we take it from there.',
  'Pending Review': 'No, we have the order. We will go over it soon.',
  'Under Review': 'No, we have the order. We are going over it now.',
  'Attention Required': 'We have the order. I will write here if anything is missing.',
  Approved: 'No, everything was there. The order is approved.',
  Rejected: 'We went over the order and it was rejected.',
  Hold: 'The order is on hold for now. I will write here once it moves again.',
  Canceled: 'The order is canceled, so there is nothing more to send.',
}

/** What some of the dealers wrote to the office, newest person first. The last `unread` aren't read yet. */
interface PersonalMessages {
  name: string
  favorite?: boolean
  unread: number
  messages: [days: number, time: string, from: 'me' | 'them', text: string][]
}
const officeMessages: PersonalMessages[] = [
  {
    name: 'Dana Dealer',
    favorite: true,
    unread: 1,
    messages: [
      [2, '10:12', 'me', 'Hi Dana, one of your orders needs a clearer utility bill.'],
      [2, '10:40', 'them', 'Thanks for the heads up. I will ask the homeowner today.'],
      [0, '9:15', 'them', '@Olive Porter the new bill is uploaded. Can you take another look?'],
    ],
  },
  {
    name: 'Rafe Winslow',
    favorite: true,
    unread: 2,
    messages: [
      [1, '15:02', 'me', 'The hold on your order is lifted.'],
      [0, '8:31', 'them', 'Great, thank you!'],
      [0, '8:32', 'them', 'How long does the engineering review take right now?'],
    ],
  },
  {
    name: 'Nell Hathaway',
    unread: 0,
    messages: [
      [3, '11:20', 'them', 'Which documents do you need for a service order?'],
      [3, '11:34', 'me', 'Only the signed agreement. No utility packet.'],
    ],
  },
  {
    name: 'Ivy Calder',
    unread: 0,
    messages: [
      [4, '14:05', 'me', 'Two of your orders were approved this morning.'],
      [4, '14:09', 'them', 'Wonderful news. We will tell the customers.'],
    ],
  },
  {
    name: 'Otis Marlowe',
    unread: 0,
    messages: [[8, '16:45', 'them', 'We are closed between the holidays, back on January 4.']],
  },
]

const drmMessages: PersonalMessages[] = [
  {
    name: 'Dana Dealer',
    favorite: true,
    unread: 1,
    messages: [
      [1, '13:20', 'me', 'Hi Dana, two of your orders are ready to submit.'],
      [0, '9:40', 'them', '@Sam Whitaker thank you, I will send them in today.'],
    ],
  },
  {
    name: 'Rafe Winslow',
    favorite: true,
    unread: 0,
    messages: [
      [2, '10:05', 'them', 'One of our orders needs attention. What is missing?'],
      [2, '10:22', 'me', 'The utility bill. Any page with the meter number works.'],
    ],
  },
  {
    name: 'Drew Halloran',
    unread: 0,
    messages: [[5, '15:30', 'me', 'Your customer accepted the proposal. Can you accept it in the portal?']],
  },
]
const personalMessages = () => (signedInUser().role === 'DRM' ? drmMessages : officeMessages)

/** The people the office can write to, every dealership's team, or a DRM's own dealers and their teams. */
export const chatContacts = () =>
  every.users.filter(
    (u) =>
      u.status === 'Active' && isMyDealership(dealershipOfUser(u.id)) && u.email !== signedInUser().email,
  )
export const favoriteContacts = () =>
  chatContacts()
    .filter((u) => personalMessages().some((p) => p.name === u.name && p.favorite))
    .map((u) => u.id)

/** The message each of them sent to several people a while ago. */
const officeCampaign = {
  name: 'Year-end deadlines',
  text: 'Orders submitted by December 30 are reviewed this year. Anything later is reviewed from January 4.',
  to: ['Dana Dealer', 'Rafe Winslow', 'Nell Hathaway', 'Ivy Calder'],
}
const drmCampaign = {
  name: 'Utility packets',
  text: 'Please send the utility packet together with the install agreement, so orders are not held up.',
  to: ['Dana Dealer', 'Rafe Winslow', 'Drew Halloran'],
}

export function sampleCampaign(): ChatCampaign {
  const { name, text, to } = signedInUser().role === 'DRM' ? drmCampaign : officeCampaign
  return {
    id: 'campaign-1',
    name,
    text,
    files: [],
    sentAt: at(10, '9:00'),
    contacts: chatContacts()
      .filter((u) => to.includes(u.name))
      .map((u) => ({ id: u.id, name: u.name, role: u.role, online: isOnline(u) })),
  }
}

/** The signed-in person's conversation with one of them. Most haven't written yet. */
export function samplePersonChat(person: PortalUser): Chat {
  const { name, role } = signedInUser()
  const written = personalMessages().find((p) => p.name === person.name)
  const messages = (written?.messages ?? []).map(([days, time, from, text], i) =>
    message(`p${i + 1}`, from, at(days, time), text, { seenBy: [] }),
  )
  // It is older than everything else they wrote.
  const campaign = sampleCampaign()
  if (campaign.contacts.some((c) => c.id === person.id))
    messages.unshift(message(campaign.id, 'me', campaign.sentAt, campaign.text, { seenBy: [] }))
  return {
    me: 'me',
    members: [
      { id: 'me', name: name ?? 'You', role, online: true },
      { id: 'them', name: person.name, role: person.role, online: isOnline(person) },
    ],
    messages,
    lastReadId: messages.at(-1 - (written?.unread ?? 0))?.id ?? null,
    typing: null,
  }
}
/** Those with something to say, and every third of the rest. */
export const isOnline = (person: PortalUser) =>
  personalMessages().some((p) => p.name === person.name && p.unread > 0) ||
  Number(person.id.replace(/\D/g, '')) % 3 === 0

/** What a person answers the office, at the same times as the team below. */
export const personAnswer = "Thanks, I got your message. I'll get back to you soon."

/** What the team answers to anything sent in the prototype, and when, in ms after it was sent. */
export const teamAnswer = {
  from: 'nia',
  text: "Thanks, we got your message. We'll look into it and answer here.",
  typingAfter: 1_500,
  sentAfter: 6_000,
}

const ownOnly = ({ accountNumber }: { accountNumber: string }) => isMine(accountNumber)

/** Up to four each of the accounts, sites and proposals with the text in their name or number. */
export function chatLinksFor(search: string): ChatLinkSuggestion[] {
  const text = search.trim().toLowerCase()
  const pick = (all: ChatLinkSuggestion[]) =>
    all.filter((s) => `${s.label} ${s.detail}`.toLowerCase().includes(text)).slice(0, 4)
  return [
    ...pick(
      every.accounts.filter(ownOnly).map((a) => ({
        group: 'Accounts',
        label: `Account #${a.accountNumber}`,
        detail: a.name,
        to: accountPath(a.accountNumber, 'details'),
      })),
    ),
    ...pick(
      every.sites
        .filter((s) => ownOnly(s) && isKept(s))
        .map((s) => ({
          group: 'Sites',
          label: `Site #${s.siteNumber}`,
          detail: `${s.name}, ${s.address}`,
          to: accountPath(s.accountNumber, 'details', s.siteNumber),
        })),
    ),
    ...pick(
      every.proposals
        .filter((p) => ownOnly(p) && isKept(p))
        .map((p) => ({
          group: 'Proposals',
          label: `Proposal #${p.proposalNumber}`,
          detail: `${p.name}, ${p.proposalName}`,
          to: proposalPath(p),
        })),
    ),
  ]
}
