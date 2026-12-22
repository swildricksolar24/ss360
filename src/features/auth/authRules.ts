const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** What's wrong with an email, or undefined if it's fine. */
export function emailProblem(email: string): string | undefined {
  if (!email.trim()) return 'Enter your email'
  if (!emailPattern.test(email.trim())) return 'Enter a valid email, like name@company.com'
}

/** Placeholder rule until the portal's real password rules are known. */
export const minPasswordLength = 8
