import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { changeKept, KeptChatsContext, type KeptChats } from './keptChats'

/** Holds what is written in every conversation but not sent, until the person signs out. */
export function KeptChatsProvider({ children }: { children: ReactNode }) {
  const [kept, setKept] = useState<KeptChats['kept']>({})
  const change = useCallback<KeptChats['change']>(
    (key, next) => setKept((all) => changeKept(all, key, next)),
    [],
  )
  const value = useMemo(() => ({ kept, change }), [kept, change])
  return <KeptChatsContext value={value}>{children}</KeptChatsContext>
}
