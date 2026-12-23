import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { useRole } from '../features/auth/signedInUser'
import { sectionsFor, type SectionId } from './navigation'

/** A page of one of the sections. Someone whose role doesn't have that section goes to their dashboard. */
export function SectionPage({ section, children }: { section: SectionId; children: ReactNode }) {
  const allowed = sectionsFor(useRole()).some((s) => s.id === section)
  return allowed ? children : <Navigate to="/dashboard" replace />
}
