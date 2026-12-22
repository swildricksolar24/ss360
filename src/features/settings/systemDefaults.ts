import type { ProjectKind, ProposalDefaults, SystemSettings } from '../../api/types'
import { parseNumber } from '../../lib/parseNumber'
import type { Problems } from './useSettingsForm'

export type Scope = keyof SystemSettings
export const markups = ['systemMarkup', 'batteryMarkup', 'addersMarkup', 'mainServiceMarkup'] as const
export type Markup = (typeof markups)[number]

/** One set of defaults, with the markups as typed. */
export type DefaultsForm = Omit<ProposalDefaults, Markup> & Record<Markup, string>
export type SystemFormValues = Record<Scope, Record<ProjectKind, DefaultsForm>>

const scopes: Scope[] = ['own', 'newUser']
const kinds: ProjectKind[] = ['residential', 'commercial']

/** Does the same thing to all four sets. */
function mapSets<A, B>(sets: Record<Scope, Record<ProjectKind, A>>, change: (set: A) => B) {
  const both = (pair: Record<ProjectKind, A>): Record<ProjectKind, B> => ({
    residential: change(pair.residential),
    commercial: change(pair.commercial),
  })
  return { own: both(sets.own), newUser: both(sets.newUser) }
}

const convert = <A, B>(set: Record<Markup, A>, change: (value: A) => B) =>
  Object.fromEntries(markups.map((m) => [m, change(set[m])])) as Record<Markup, B>

export const setToForm = (set: ProposalDefaults): DefaultsForm => ({
  ...set,
  ...convert(set, (n) => (n === null ? '' : String(n))),
})
export const setFromForm = (set: DefaultsForm): ProposalDefaults => ({ ...set, ...convert(set, parseNumber) })

/** Problems with one set, by markup. */
export const setProblems = (set: DefaultsForm): Problems =>
  convert(set, (typed) => (Number.isNaN(parseNumber(typed)) ? 'Enter a number, like 10' : undefined))

export const toForm = (settings: SystemSettings): SystemFormValues => mapSets(settings, setToForm)

export const fromForm = (values: SystemFormValues): SystemSettings => mapSets(values, setFromForm)

/** Problems are named by where they are: "own.residential.systemMarkup". */
export function systemProblems(values: SystemFormValues): Problems {
  const problems: Problems = {}
  for (const scope of scopes)
    for (const kind of kinds)
      for (const [markup, problem] of Object.entries(setProblems(values[scope][kind])))
        if (problem) problems[`${scope}.${kind}.${markup}`] = problem
  return problems
}
