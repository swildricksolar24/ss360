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

/** Fields to fill in on the login page, through router state: from the helper, or on the way back from password reset (email only). */
export interface LoginPrefill {
  prefill: { email: string; password?: string }
}

/** The login page's email, handed to forgot password and register so it needn't be typed twice. */
export interface TypedEmailState {
  email: string
}

/** Tells the login page that a new password was just saved. */
export interface PasswordChangedState {
  passwordChanged: true
}

/** What the login page hands the dashboard through router state. */
export interface SignInState {
  email: string
  name?: string
  role?: string
}
