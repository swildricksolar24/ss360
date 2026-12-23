import { useEffect, useRef, useState } from 'react'
import type { VoiceRecording, VoiceTools } from './voice'

type Recorded = { state: 'recorded'; file: File; url: string }

/** Records one voice message at a time, to listen to before it is sent. */
export function useVoiceRecorder(tools: VoiceTools, onSay: (text: string) => void) {
  const [now, setNow] = useState<{ state: 'idle' } | { state: 'recording' } | Recorded>({ state: 'idle' })
  const recording = useRef<VoiceRecording>(null)
  const gone = useRef(false)

  // Lets go of the microphone when the chat closes.
  useEffect(() => {
    gone.current = false
    return () => {
      gone.current = true
      void recording.current?.stop()
      recording.current = null
    }
  }, [])

  async function start() {
    try {
      const started = await tools.startVoiceRecording()
      if (!started) return onSay('To record a message, let this site use your microphone.')
      if (gone.current) return void started.stop()
      recording.current = started
      setNow({ state: 'recording' })
    } catch {
      onSay("Couldn't record. Check your microphone and try again.")
    }
  }

  async function stop() {
    const file = await recording.current?.stop()
    recording.current = null
    if (file && !gone.current) setNow({ state: 'recorded', file, url: URL.createObjectURL(file) })
  }

  function discard() {
    void recording.current?.stop()
    recording.current = null
    if (now.state === 'recorded') URL.revokeObjectURL(now.url)
    setNow({ state: 'idle' })
  }

  return { ...now, start, stop, discard }
}
