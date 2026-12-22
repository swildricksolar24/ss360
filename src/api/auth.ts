import { useMutation } from '@tanstack/react-query'
import { ApiError, apiPost } from './client'
import type { Registration } from './types'

/** Asks for a reset link. The answer is the same whether or not the email has an account. */
export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: (email: string) => apiPost('/auth/forgot-password', { email }),
  })
}

/** Saves a new password, using the one-time token from the emailed link. */
export function useResetPassword() {
  return useMutation({
    mutationFn: (reset: { token: string; password: string }) => apiPost('/auth/reset-password', reset),
  })
}

/** Applies for a dealer account. */
export function useRegister() {
  return useMutation({
    mutationFn: (registration: Registration) => apiPost('/auth/register', registration),
  })
}

/** The API answers 410 Gone when a reset link is used up, too old or not real. */
export const isLinkExpired = (error: unknown) => error instanceof ApiError && error.status === 410
