export interface VoiceRecording {
  /** Ends the recording and answers with it. */
  stop: () => Promise<File>
}

/** The browser asks to use the microphone. Answers null if the person says no. */
async function startVoiceRecording(): Promise<VoiceRecording | null> {
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'NotAllowedError') return null
    throw error
  }
  const type = MediaRecorder.isTypeSupported('audio/mp4') ? 'audio/mp4' : 'audio/webm'
  const recorder = new MediaRecorder(stream, { mimeType: type })
  const parts: Blob[] = []
  recorder.ondataavailable = (event) => parts.push(event.data)
  const finished = new Promise<File>((resolve) => {
    recorder.onstop = () => {
      stream.getTracks().forEach((track) => track.stop())
      resolve(new File(parts, `voice-message.${type.split('/')[1]}`, { type }))
    }
  })
  recorder.start()
  return {
    stop: () => {
      if (recorder.state !== 'inactive') recorder.stop()
      return finished
    },
  }
}

const canRecordVoice = () =>
  'MediaRecorder' in window && typeof navigator.mediaDevices?.getUserMedia === 'function'

/** What the message box uses. Stories and tests hand it stand-ins. */
export const voiceTools = { startVoiceRecording, canRecordVoice }
export type VoiceTools = typeof voiceTools
