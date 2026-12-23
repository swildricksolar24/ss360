import { useState } from 'react'
import type { PersonErrors, PersonForm } from './person'

/** The answers and errors of a form about someone. Changing an answer clears its error. */
export function usePersonForm<T extends PersonForm>(empty: T) {
  const [values, setValues] = useState(empty)
  const [errors, setErrors] = useState<PersonErrors>({})
  function set(change: Partial<T>) {
    setValues((v) => ({ ...v, ...change }))
    setErrors((e) => ({
      ...e,
      ...Object.fromEntries(Object.keys(change).map((field) => [field, undefined])),
    }))
  }
  return { values, errors, setErrors, set, dirty: values !== empty }
}
