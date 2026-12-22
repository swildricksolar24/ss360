import { useNavigate, useSearchParams } from 'react-router'
import { isLinkExpired, useResetPassword } from '../../api/auth'
import { AuthLayout } from './AuthLayout'
import { LinkExpiredView, ResetPasswordView } from './ResetPasswordView'
import type { PasswordChangedState } from './sampleAccounts'

/** Where the emailed link lands (`/resetpassword?token=…`). Saving goes back to sign in. */
export function ResetPasswordPage() {
  const navigate = useNavigate()
  const token = useSearchParams()[0].get('token')
  const reset = useResetPassword()

  return (
    <AuthLayout>
      {!token || isLinkExpired(reset.error) ? (
        <LinkExpiredView />
      ) : (
        <ResetPasswordView
          saving={reset.isPending}
          failed={reset.isError}
          onSave={(password) =>
            reset.mutate(
              { token, password },
              {
                onSuccess: () =>
                  navigate('/login', {
                    replace: true,
                    state: { passwordChanged: true } satisfies PasswordChangedState,
                  }),
              },
            )
          }
        />
      )}
    </AuthLayout>
  )
}
