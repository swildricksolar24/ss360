import type { FindUtilities } from '../../api/sites'
import type { NewSite } from '../../api/types'
import { FormDialog, useFormSending } from '../../components/form'
import { useSiteForm } from './siteForm'
import { SiteFields } from './SiteFields'

export interface AddSiteDialogProps {
  customer: string
  accountNumber: string
  findUtilities: FindUtilities
  /** Saves the site. The window stays open with an error if this fails. */
  onSubmit: (site: NewSite) => Promise<void>
  onClose: () => void
}

/**
 * Adds a site to an account. Same questions as the live portal's Add New Site window, on the form
 * standard. The utilities on offer depend on the address.
 */
export function AddSiteDialog({
  customer,
  accountNumber,
  findUtilities,
  onSubmit,
  onClose,
}: AddSiteDialogProps) {
  const form = useSiteForm(findUtilities)
  const { state: sending, send } = useFormSending()

  function submit() {
    if (form.validate()) void send(() => onSubmit(form.toSite()))
  }

  return (
    <FormDialog
      title="Add New Site"
      description={`${customer} · Account ${accountNumber}`}
      submitLabel="Add Site"
      onSubmit={submit}
      onClose={onClose}
      dirty={form.dirty}
      state={sending}
    >
      <SiteFields form={form} />
    </FormDialog>
  )
}
