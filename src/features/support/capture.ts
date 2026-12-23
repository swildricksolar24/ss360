/** Put on anything that shouldn't be in the picture, e.g. the "Taking a screenshot" spinner. */
export const notInScreenshot = { 'data-not-in-screenshot': '' }

/** A picture of the page as it is on screen now. */
export async function takeScreenshot(): Promise<File> {
  // Only downloaded when someone takes a screenshot.
  const { default: html2canvas } = await import('html2canvas-pro')
  const canvas = await html2canvas(document.body, {
    x: window.scrollX,
    y: window.scrollY,
    width: window.innerWidth,
    height: window.innerHeight,
    logging: false,
    ignoreElements: (element) => element.hasAttribute('data-not-in-screenshot'),
  })
  const image = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!image) throw new Error('The screenshot came out empty')
  return new File([image], 'screenshot.png', { type: 'image/png' })
}

export interface ScreenRecording {
  stop: () => void
  /** The video, once stopped: by `stop`, or with the browser's own "Stop sharing" button. */
  finished: Promise<File>
}

/** Phones and some browsers can't record the screen. */
export const canRecordScreen = () =>
  'MediaRecorder' in window && typeof navigator.mediaDevices?.getDisplayMedia === 'function'

/** The browser asks which screen, window or tab to record. Answers null if the person says no. */
export async function startRecording(): Promise<ScreenRecording | null> {
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: true })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'NotAllowedError') return null
    throw error
  }
  const type = MediaRecorder.isTypeSupported('video/mp4') ? 'video/mp4' : 'video/webm'
  const recorder = new MediaRecorder(stream, { mimeType: type })
  const parts: Blob[] = []
  recorder.ondataavailable = (event) => parts.push(event.data)
  const finished = new Promise<File>((resolve) => {
    recorder.onstop = () => {
      stream.getTracks().forEach((track) => track.stop())
      resolve(new File(parts, `screen-recording.${type.split('/')[1]}`, { type }))
    }
  })
  recorder.start()
  return { stop: () => recorder.state !== 'inactive' && recorder.stop(), finished }
}

/** What the Report an Issue form uses. Stories and tests hand it stand-ins. */
export const captureTools = { takeScreenshot, startRecording, canRecordScreen }
export type CaptureTools = typeof captureTools
