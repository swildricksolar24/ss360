export const maxRoleName = 50

/** What's wrong with a new role's name, or undefined if it's fine. */
export function roleNameProblem(name: string, taken: string[]): string | undefined {
  const typed = name.trim().toLowerCase()
  if (!typed) return 'Enter a name for the role'
  if (taken.some((t) => t.toLowerCase() === typed)) return 'There is already a role with this name'
}
