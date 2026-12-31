import InfoOutlined from '@mui/icons-material/InfoOutlined'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import { useState, type ReactNode } from 'react'
import type { Account, OrderDetail, PortalUser } from '../../api/types'
import { HistoryDialog, StatusChip } from '../../components/data'
import { textStyle } from '../../theme'
import { accountCard, accountCardPadding } from '../accounts/accountCard'

export interface OrderFactsCardProps {
  account: Account
  detail: OrderDetail
  /** The account's rep, once the users have loaded. */
  rep?: Pick<PortalUser, 'email' | 'phone'>
}

/** Live's card at the top of an order: whose it is, who sold it, where it stands and what it is. */
export function OrderFactsCard({ account, detail, rep }: OrderFactsCardProps) {
  const [historyShown, setHistoryShown] = useState(false)
  const { order, drm, projectNumber, history } = detail
  const chip = (label: string | null) => <StatusChip label={label} />
  const groups: [label: string, facts: [term: string, value: ReactNode][]][] = [
    [
      'Customer',
      [
        ['Account', account.accountNumber],
        ['Phone', account.phone || '--'],
        ['Email', account.email],
        ['Company', account.company ?? '--'],
      ],
    ],
    [
      'Dealer and rep',
      [
        ['Dealer', order.dealer],
        ['Account Rep', order.accountRep],
        ['Rep Phone', rep?.phone || '--'],
        ['Rep Email', rep?.email ?? '--'],
      ],
    ],
    [
      'Status',
      [
        ['Agreement', order.proposalNumber],
        [
          'Order Status',
          <>
            {chip(order.orderStatus)}
            <IconButton size="small" aria-label="Order History Status" onClick={() => setHistoryShown(true)}>
              <InfoOutlined fontSize="small" />
            </IconButton>
          </>,
        ],
        ['Doc Status', chip(order.documentStatus)],
        ['Eng Status', chip(order.engineeringStatus)],
      ],
    ],
    [
      'Project',
      [
        ['DRM', drm],
        ['Project #', projectNumber],
        ['Source', account.source],
        ['Proposal Type', order.type],
      ],
    ],
  ]
  return (
    <Box component="header" sx={{ ...accountCard, p: accountCardPadding }}>
      <Typography variant="h1">{account.name}</Typography>
      <Box
        sx={{
          mt: 2,
          display: 'grid',
          columnGap: 3,
          rowGap: 1.5,
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            sm: 'repeat(2, minmax(0, 1fr))',
            xl: 'repeat(4, minmax(0, 1fr))',
          },
        }}
      >
        {groups.map(([label, facts]) => (
          <Box
            key={label}
            component="dl"
            aria-label={label}
            sx={{
              m: 0,
              display: 'grid',
              alignContent: 'start',
              gridTemplateColumns: 'max-content minmax(0, 1fr)',
              columnGap: 1.5,
              rowGap: 0.75,
              ...textStyle.small,
              '& dt': { color: 'text.secondary', minHeight: 26, display: 'flex', alignItems: 'center' },
              '& dd': {
                m: 0,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 0.5,
                minWidth: 0,
                overflowWrap: 'anywhere',
              },
            }}
          >
            {facts.map(([term, value]) => (
              <Box key={term} sx={{ display: 'contents' }}>
                <dt>{term}</dt>
                <dd>{value}</dd>
              </Box>
            ))}
          </Box>
        ))}
      </Box>
      {historyShown && (
        <HistoryDialog title="Order History Status" events={history} onClose={() => setHistoryShown(false)} />
      )}
    </Box>
  )
}
