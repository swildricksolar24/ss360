import { useLocation } from 'react-router'
import { useRegister } from '../../api/auth'
import { AuthLayout } from './AuthLayout'
import { RegisteredView, RegisterView } from './RegisterView'
import type { TypedEmailState } from './sampleAccounts'

/** Register for an account: a tab on the live portal's login page, its own page here. */
export function RegisterPage() {
  const typed = (useLocation().state as TypedEmailState | null)?.email
  const register = useRegister()

  return register.isSuccess ? (
    <AuthLayout>
      <RegisteredView {...register.variables} />
    </AuthLayout>
  ) : (
    <AuthLayout wide>
      <RegisterView
        initial={{ email: typed ?? '' }}
        sending={register.isPending}
        failed={register.isError}
        onSubmit={register.mutate}
      />
    </AuthLayout>
  )
}
