import type { DesignRequest } from '../../api/types'

/**
 * Made-up sample records. Shapes match the live portal; names and numbers are invented.
 * Never paste real customer or rep data here.
 */
export const designRequests: DesignRequest[] = [
  {
    requestNumber: '101-0001-01-01',
    type: 'New Proposal',
    proposalNumber: null,
    requestedOn: '2026-12-19T15:48:00',
    accountRep: 'Jordan Avery',
    status: 'New',
  },
  {
    requestNumber: '101-0002-01-01',
    type: 'New Proposal',
    proposalNumber: null,
    requestedOn: '2026-12-18T12:39:00',
    accountRep: 'Casey Morgan',
    status: 'New',
  },
  {
    requestNumber: '102-0003-01-002',
    type: 'Existing Proposal',
    proposalNumber: '102-0003-01-02',
    requestedOn: '2026-12-16T16:38:00',
    accountRep: 'Jordan Avery',
    status: 'New',
  },
  {
    requestNumber: '103-0004-01-001',
    type: 'New Proposal',
    proposalNumber: null,
    requestedOn: '2026-12-13T11:11:00',
    accountRep: 'Riley Chen',
    status: 'In Progress',
  },
  {
    requestNumber: '104-0005-01-001',
    type: 'Existing Proposal',
    proposalNumber: '104-0005-01-01',
    requestedOn: '2026-12-07T08:20:00',
    accountRep: 'Taylor Brooks',
    status: 'Completed',
  },
  {
    requestNumber: '105-0006-01-001',
    type: 'New Proposal',
    proposalNumber: null,
    requestedOn: '2026-12-03T17:17:00',
    accountRep: 'Morgan Ellis',
    status: 'Canceled',
  },
]
