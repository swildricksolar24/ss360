import type { ReactNode } from 'react'
import { AccountView } from '../features/accounts/AccountView'
import { accountDetail } from '../mocks/data/dealer'

const nothing = async () => {}

export interface InsideAccountProps {
  accountNumber: string
  siteNumber: string
  tab: 'proposals' | 'orders'
  children: ReactNode
}

/** For stories: a proposal or order as it is on the page, under its account's own card. */
export function InsideAccount({ accountNumber, siteNumber, tab, children }: InsideAccountProps) {
  const detail = accountDetail(accountNumber)!
  return (
    <AccountView
      detail={detail}
      tab={tab}
      siteNumber={siteNumber}
      record={children}
      onDesignRequest={nothing}
      onSurveyRequest={nothing}
      findUtilities={async () => []}
      onAddSite={async () => detail.sites[0]}
      onAdd={{ file: nothing, note: nothing, contact: nothing, referral: nothing }}
      takenEmails={[]}
      projectDetails={() => null}
      chat={() => null}
    />
  )
}
