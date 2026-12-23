import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import type { DealerDetail } from '../../api/types'
import { PageHeader, StatusChip } from '../../components/data'
import { AccountSection } from '../accounts/AccountSection'
import { RecordFooter } from '../accounts/RecordFooter'
import { FactGrid } from '../orders/FactGrid'
import type { DealerOffice } from './useDealerOffice'

export interface DealerDetailViewProps {
  detail: DealerDetail
  office: DealerOffice
}

/** Live's User Details: the person, and what their company gave when it signed up. To read only. */
export function DealerDetailView({ detail: { dealer, company }, office }: DealerDetailViewProps) {
  const facts = (list: [string, string][]): [string, string][] => list.map(([k, v]) => [k, v || '--'])
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
        minHeight: '100%',
        mb: 'calc(-1 * var(--page-pad-bottom, 0px))',
      }}
    >
      <PageHeader title="User Details" actions={<StatusChip label={dealer.status} />} />
      <AccountSection title="Dealer & Company Info">
        <FactGrid
          label="Dealer & Company Info"
          facts={facts([
            ['Name', dealer.name],
            ['Dealer ID', dealer.dealerId],
            ['Email', dealer.email],
            ['Cell', dealer.phone],
            ['Position', dealer.role],
            ['Registered as', company.registeredAs],
            ['Legal Business Name', company.legalName],
            ['DBA', company.dba],
            ['Display Name in Proposal', company.displayName],
            ['EIN', company.ein],
            ['Business Structure', company.structure],
            ['Year Established', company.yearEstablished],
            ['Registration State', company.registrationState],
            ['Business Type', company.businessType],
            ['Expected Annual Volume', company.expectedVolume],
            ['Number of Employees', company.employees],
            ['Additional Information', company.additionalInfo],
          ])}
        />
      </AccountSection>
      <AccountSection title="Address">
        <FactGrid
          label="Address"
          facts={facts([
            ['Address', company.address],
            ['Address line 2', company.address2],
            ['City', company.city],
            ['State', company.state],
            ['Zip', company.zip],
            ['Country', company.country],
          ])}
        />
      </AccountSection>
      <AccountSection title="How did you hear about us?">
        <FactGrid
          label="How did you hear about us?"
          facts={facts([
            ['Source', company.heardFrom],
            ['First and Last Name', company.referredBy],
          ])}
        />
      </AccountSection>
      <RecordFooter
        label="User actions"
        factsLabel="This user"
        facts={[
          ['Dealer ID', dealer.dealerId],
          ['Name', dealer.name],
          ['Company', dealer.company],
        ]}
        backTo="/users"
        backLabel="Back to list"
      >
        <Button
          variant="contained"
          disabled={dealer.status !== 'Active'}
          onClick={() => office.loginAs(dealer)}
        >
          Login as Dealer
        </Button>
      </RecordFooter>
    </Box>
  )
}
