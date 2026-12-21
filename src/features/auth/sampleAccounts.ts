/**
 * Made-up accounts for the prototype's "Sign in as…" helper. Not real people or credentials:
 * picking one fills in the login form, and the prototype checks nothing, so the password is a
 * placeholder and the account only decides who the dashboard greets. The prototype
 * shows the Dealer view; other UAT roles are added as they are mapped.
 */
export interface SampleAccount {
  name: string
  email: string
  role: string
  /** Placeholder typed into the form. The prototype accepts any password. */
  password: string
}

export const sampleAccounts: SampleAccount[] = [
  { name: 'Dana Dealer', email: 'dana.dealer@example.com', role: 'Dealer', password: 'sample-password' },
]

/** What the helper hands the login page through router state: the fields to fill in. */
export interface LoginPrefill {
  prefill: { email: string; password: string }
}

/** What the login page hands the dashboard through router state. */
export interface SignInState {
  email: string
  name?: string
  role?: string
}
