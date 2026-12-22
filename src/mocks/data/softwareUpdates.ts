import type { SoftwareUpdate } from '../../api/types'

/** Made-up release notes, in the shape of the live portal's Software Updates window. */
export const softwareUpdates: SoftwareUpdate[] = [
  {
    releasedOn: '2026-12-15T12:00:00.000Z',
    topics: [
      {
        title: 'Accounts',
        changes: [
          'An account with several sites shows one site at a time.',
          'Table columns can be hidden, moved and frozen.',
        ],
      },
      { title: 'Forms', changes: ['Every form shows which fields are required and which are optional.'] },
    ],
  },
  {
    releasedOn: '2026-11-15T12:00:00.000Z',
    topics: [{ title: 'Orders', changes: ['Orders that need changes are listed first on the dashboard.'] }],
  },
]
