/**
 * Made-up accounts for the prototype's "Sign in as…" helper. Not real people or credentials:
 * the prototype checks nothing, so these only fill in who the dashboard greets.
 */
export interface SampleAccount {
  name: string
  email: string
  role: string
}

export const sampleAccounts: SampleAccount[] = [
  { name: 'Dana Dealer', email: 'dealer@example.com', role: 'Dealer' },
  { name: 'Riley Rep', email: 'rep@example.com', role: 'Account Rep' },
  { name: 'Devon Designer', email: 'designer@example.com', role: 'Designer' },
  { name: 'Alex Admin', email: 'admin@example.com', role: 'Admin' },
]

/** What the login page hands the dashboard through router state. */
export interface SignInState {
  email: string
  name?: string
  role?: string
}
