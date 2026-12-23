/**
 * Made-up accounts for the prototype's "Sign in as…" helper. Not real people or credentials:
 * picking one fills in the login form, and the prototype checks nothing, so the password is a
 * placeholder. The account decides whose name the app shows, and which role's view of the portal.
 * Other roles are added as they are mapped (docs/portal-map.md → Roles).
 */
/** DRM is Solar Topps' dealer relationship manager, who looks after some of the dealers. */
export type Role = 'Dealer' | 'Order Processor Admin' | 'DRM'

/** Whether they review orders and answer requests. Everyone else only follows them. */
export const processesOrders = (role: Role) => role === 'Order Processor Admin'

export interface SampleAccount {
  name: string
  email: string
  role: Role
  /** The dealership whose records they see. Null for the office, which sees every dealer's, or a DRM's own dealers'. */
  dealerId: string | null
  /** Placeholder typed into the form. The prototype accepts any password. */
  password: string
}

export const sampleAccounts: SampleAccount[] = [
  {
    name: 'Dana Dealer',
    email: 'dana.dealer@example.com',
    role: 'Dealer',
    dealerId: 'D1001',
    password: 'sample-password',
  },
  {
    name: 'Olive Porter',
    email: 'olive.porter@example.com',
    role: 'Order Processor Admin',
    dealerId: null,
    password: 'sample-password',
  },
  {
    name: 'Sam Whitaker',
    email: 'sam.whitaker@example.com',
    role: 'DRM',
    dealerId: null,
    password: 'sample-password',
  },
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
