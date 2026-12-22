import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { useEffect, useRef, type FormEvent, type ReactNode } from 'react'
import { Link as RouterLink } from 'react-router'
import { ColorModeToggle } from '../../app/ColorModeToggle'
import { Logo } from '../../components/Logo'
import { HelperMenu } from './HelperMenu'
import { LoginBackdrop } from './LoginBackdrop'
import type { LoginPrefill } from './sampleAccounts'

interface AuthLayoutProps {
  /** Room for a two-column form, instead of a single card. */
  wide?: boolean
  children: ReactNode
}

/** The screen behind sign-in, password reset and register: backdrop, helper, light/dark button and logo. */
export function AuthLayout({ wide = false, children }: AuthLayoutProps) {
  return (
    <Box
      component="main"
      sx={{
        position: 'relative',
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        p: 3,
        pt: 10,
        bgcolor: 'background.default',
        overflow: 'hidden',
      }}
    >
      <LoginBackdrop />
      {/* Top-right, as in the app's top bar: the prototype's sign-in menu, then light/dark. */}
      <Box sx={{ position: 'absolute', top: 24, right: 24, zIndex: 1, display: 'flex', gap: 1 }}>
        <HelperMenu />
        <ColorModeToggle />
      </Box>

      <Box
        sx={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          maxWidth: wide ? 840 : 440,
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <Logo size={56} />
        </Box>
        {children}
      </Box>
    </Box>
  )
}

interface AuthCardProps {
  title: string
  text: ReactNode
  /** Makes the card a form. */
  onSubmit?: () => void
  /** Moves focus to the title, for a step that replaces another, so screen readers announce it. */
  focusTitle?: boolean
  children: ReactNode
}

/** The card in the middle: a centered title and line of text, then the step's fields and buttons. */
export function AuthCard({ title, text, onSubmit, focusTitle = false, children }: AuthCardProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (focusTitle) heading.current?.focus()
  }, [focusTitle])

  const form = onSubmit && {
    component: 'form',
    noValidate: true,
    onSubmit: (event: FormEvent) => {
      event.preventDefault()
      onSubmit()
    },
  }

  return (
    <Card {...form} sx={{ p: 4, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <Box sx={{ textAlign: 'center' }}>
        <Typography
          variant="h1"
          ref={heading}
          tabIndex={focusTitle ? -1 : undefined}
          sx={{ '&:focus': { outline: 'none' } }}
        >
          {title}
        </Typography>
        <Typography variant="body1" sx={{ color: 'st.soft', mt: 0.5, overflowWrap: 'anywhere' }}>
          {text}
        </Typography>
      </Box>
      {children}
    </Card>
  )
}

/** The links under a divider at the bottom of the card. */
export function AuthLinks({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 1,
        pt: 2.5,
        borderTop: 1,
        borderColor: 'divider',
      }}
    >
      {children}
    </Box>
  )
}

/** A dashed box for what the prototype leaves out or fakes. */
export function PrototypeNote({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        p: 2,
        textAlign: 'center',
        border: 1,
        borderStyle: 'dashed',
        borderColor: 'divider',
        borderRadius: 1,
        bgcolor: 'background.default',
      }}
    >
      <Typography variant="body2" color="text.secondary">
        {children}
      </Typography>
    </Box>
  )
}

/** Back to the sign-in form, keeping the email if there is one. */
export function BackToSignIn({ email }: { email?: string }) {
  return (
    <Link
      component={RouterLink}
      to="/login"
      state={email ? ({ prefill: { email } } satisfies LoginPrefill) : undefined}
      underline="hover"
      variant="subtitle2"
    >
      Back to sign in
    </Link>
  )
}
