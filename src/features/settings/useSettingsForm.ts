import { useRef, useState } from 'react'
import { useFormSending, useUnsavedChanges } from '../../components/form'

export type Problems = Partial<Record<string, string>>

export interface SettingsFormOptions<T> {
  /** What is saved now, as the fields hold it. */
  saved: T
  /** What's wrong with the answers, by field. Empty when they are fine. */
  check?: (values: T) => Problems
  /** Called with the problems a save found, e.g. to show the part of the form they are in. */
  onProblems?: (problems: Problems) => void
  onSave: (values: T) => Promise<void>
}

/** The state behind one Settings tab. Unlike other forms, it stays on screen after saving. */
export function useSettingsForm<T>({ saved, check, onProblems, onSave }: SettingsFormOptions<T>) {
  // What was saved when the tab opened, so a refresh in the background doesn't undo typing.
  const [start, setStart] = useState(saved)
  const [values, setValues] = useState(saved)
  const [problems, setProblems] = useState<Problems>({})
  const [justSaved, setJustSaved] = useState(false)
  const { state, send, reset } = useFormSending()
  const root = useRef<HTMLDivElement>(null)
  const dirty = JSON.stringify(values) !== JSON.stringify(start)

  async function save() {
    const found = check?.(values) ?? {}
    setProblems(found)
    if (Object.values(found).some(Boolean)) {
      onProblems?.(found)
      return false
    }
    if (!(await send(() => onSave(values)))) return false
    reset()
    setStart(values)
    setJustSaved(true)
    return true
  }

  const unsaved = useUnsavedChanges({ dirty, saving: state === 'sending', save, form: root })

  return {
    root,
    values,
    problems,
    dirty,
    state,
    save,
    justSaved,
    closeNotice: () => setJustSaved(false),
    leaveDialog: unsaved.dialog,
    /** Changes some answers, and clears the problems of the fields named. */
    change: (update: (values: T) => T, ...fields: string[]) => {
      setValues(update)
      if (fields.length)
        setProblems((p) => ({ ...p, ...Object.fromEntries(fields.map((f) => [f, undefined])) }))
    },
    /** Puts other answers in the form. Nothing is saved until Save changes. */
    fill: (next: T) => {
      setValues(next)
      setProblems({})
      reset()
    },
    undo: () => {
      setValues(start)
      setProblems({})
      reset()
    },
  }
}

export type SettingsFormState<T> = ReturnType<typeof useSettingsForm<T>>
