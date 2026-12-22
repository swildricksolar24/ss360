import { useState } from 'react'
import { useLocation } from 'react-router'
import { useRequestPasswordReset } from '../../api/auth'
import { sampleResetToken } from '../../mocks/data/auth'
import { AuthLayout } from './AuthLayout'
import { CheckEmailView, ForgotPasswordView } from './ForgotPasswordView'
import type { TypedEmailState } from './sampleAccounts'

/** Forgot password, at the live portal's address: ask for the email, then say to check it. */
export function ForgotPasswordPage() {
  const typed = (useLocation().state as TypedEmailState | null)?.email
  const [email, setEmail] = useState(typed)
  const [step, setStep] = useState<'ask' | 'sent'>('ask')
  const [resent, setResent] = useState(false)
  const request = useRequestPasswordReset()

  return (
    <AuthLayout>
      {step === 'ask' ? (
        <ForgotPasswordView
          initialEmail={email}
          sending={request.isPending}
          failed={request.isError}
          onSend={(to) => {
            setEmail(to)
            setResent(false)
            request.mutate(to, { onSuccess: () => setStep('sent') })
          }}
        />
      ) : (
        <CheckEmailView
          email={email ?? ''}
          sending={request.isPending}
          failed={request.isError}
          resent={resent}
          sampleLink={`/resetpassword?token=${sampleResetToken}`}
          onResend={() => request.mutate(email ?? '', { onSuccess: () => setResent(true) })}
          onChangeEmail={() => {
            request.reset()
            setStep('ask')
          }}
        />
      )}
    </AuthLayout>
  )
}
