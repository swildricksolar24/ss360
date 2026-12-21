/**
 * Shapes of portal records. Phase 2 fills these in from the live portal map (docs/portal-map.md).
 */

export type DesignRequestType = 'New Proposal' | 'Existing Proposal'
export type DesignRequestStatus = 'New' | 'In Progress' | 'Completed' | 'Canceled'

export interface DesignRequest {
  /** e.g. "017-0298-01-01" */
  requestNumber: string
  type: DesignRequestType
  /** Only set for Existing Proposal requests. */
  proposalNumber: string | null
  /** ISO 8601 timestamp. */
  requestedOn: string
  accountRep: string
  status: DesignRequestStatus
}
