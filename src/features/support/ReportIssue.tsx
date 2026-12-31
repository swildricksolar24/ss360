import DeleteOutlined from '@mui/icons-material/DeleteOutlined'
import PhotoCameraOutlined from '@mui/icons-material/PhotoCameraOutlined'
import StopCircleOutlined from '@mui/icons-material/StopCircleOutlined'
import VideocamOutlined from '@mui/icons-material/VideocamOutlined'
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined'
import Alert from '@mui/material/Alert'
import Backdrop from '@mui/material/Backdrop'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import IconButton from '@mui/material/IconButton'
import Portal from '@mui/material/Portal'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { IssueReport } from '../../api/types'
import { LargePicture } from '../../components/data'
import { FieldGrid, FormDialog, FormSection, TextField, useFormSending } from '../../components/form'
import { layout, radius } from '../../theme'
import { captureTools, notInScreenshot, type CaptureTools, type ScreenRecording } from './capture'

export interface ReportIssueProps {
  /** The page the problem is on, sent with the report. */
  page: string
  /** Sends the report. The form stays open with an error if this fails. */
  onSend: (report: IssueReport) => Promise<void>
  onClose: () => void
  tools?: CaptureTools
}

/** The live portal's limit. */
const maxSizeMb = 100

interface Capture {
  file: File
  /** Where the browser can show it from. */
  url: string
}
type Kind = 'screenshot' | 'recording'
const toAttached = (capture?: Capture) =>
  capture ? { name: capture.file.name, size: capture.file.size } : null

/**
 * The Report an Issue form, on the form standard. It steps aside while a screenshot is taken, and
 * while the screen is being recorded, so the problem can be shown. What was typed stays.
 */
export function ReportIssue({ page, onSend, onClose, tools = captureTools }: ReportIssueProps) {
  const [issue, setIssue] = useState('')
  const [error, setError] = useState<string>()
  const [captures, setCaptures] = useState<Partial<Record<Kind, Capture>>>({})
  const [problem, setProblem] = useState<string>()
  const [step, setStep] = useState<'form' | 'capturing' | 'recording'>('form')
  const [viewing, setViewing] = useState(false)
  const recording = useRef<ScreenRecording>(null)
  const urls = useRef<string[]>([])
  const { state, send } = useFormSending()

  // Leaving, e.g. by signing out, stops a recording that is still going.
  useEffect(
    () => () => {
      recording.current?.stop()
      urls.current.forEach((url) => URL.revokeObjectURL(url))
      urls.current = []
    },
    [],
  )

  function keep(kind: Kind, file: File) {
    if (file.size > maxSizeMb * 1024 * 1024) return setProblem(`The ${kind} is over ${maxSizeMb} MB.`)
    const url = URL.createObjectURL(file)
    urls.current.push(url)
    setCaptures((now) => ({ ...now, [kind]: { file, url } }))
  }
  const remove = (kind: Kind) => setCaptures((now) => ({ ...now, [kind]: undefined }))

  async function screenshot() {
    setProblem(undefined)
    setStep('capturing')
    try {
      // Gives the form a moment to disappear first.
      await new Promise((resolve) => setTimeout(resolve, 100))
      keep('screenshot', await tools.takeScreenshot())
    } catch {
      setProblem("Couldn't take the screenshot. Try again, or describe what you see.")
    }
    setStep('form')
  }

  async function record() {
    setProblem(undefined)
    try {
      recording.current = await tools.startRecording()
      if (!recording.current) return
      setStep('recording')
      keep('recording', await recording.current.finished)
    } catch {
      setProblem("Couldn't record the screen. Try again, or describe what you see.")
    }
    recording.current = null
    setStep('form')
  }

  function submit() {
    const text = issue.trim()
    setError(text ? undefined : 'Describe the issue')
    if (!text) return
    void send(() =>
      onSend({
        issue: text,
        page,
        screenshot: toAttached(captures.screenshot),
        recording: toAttached(captures.recording),
      }),
    )
  }

  if (step === 'capturing')
    return (
      <Backdrop
        open
        {...notInScreenshot}
        role="status"
        sx={{ zIndex: (theme) => theme.zIndex.modal, color: 'common.white' }}
      >
        <CircularProgress color="inherit" aria-label="Taking a screenshot" />
      </Backdrop>
    )

  if (step === 'recording')
    return (
      <Portal>
        <Box
          sx={{
            position: 'fixed',
            left: 0,
            right: 0,
            bottom: 24,
            zIndex: 'snackbar',
            display: 'flex',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <Button
            variant="contained"
            color="error"
            startIcon={<StopCircleOutlined />}
            onClick={() => recording.current?.stop()}
            autoFocus
            sx={{ pointerEvents: 'auto' }}
          >
            Stop Screen Recording
          </Button>
        </Box>
      </Portal>
    )

  const { screenshot: picture, recording: video } = captures
  return (
    <>
      <FormDialog
        title="Report an Issue"
        description="We also send the page you're on, and your name, email and phone number."
        size="sm"
        submitLabel="Send Report"
        onSubmit={submit}
        onClose={onClose}
        dirty={issue.trim() !== '' || Boolean(picture ?? video)}
        state={state}
        failedMessage="Couldn't send the report. Check your connection and try again."
      >
        <FormSection title="What happened?" headingLevel={3}>
          <FieldGrid columns={1}>
            <TextField
              label="Issue"
              required
              multiline
              minRows={5}
              maxRows={12}
              value={issue}
              onChange={(event) => {
                setIssue(event.target.value)
                setError(undefined)
              }}
              error={error}
              helperText="What you were doing, what you expected, and what you saw instead."
            />
          </FieldGrid>
        </FormSection>
        <FormSection
          title="Show us"
          headingLevel={3}
          description="Optional. This form steps aside, so the page can be seen."
        >
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
            {!picture && (
              <Button
                variant="outlined"
                startIcon={<PhotoCameraOutlined />}
                onClick={() => void screenshot()}
              >
                Take Screenshot
              </Button>
            )}
            {!video && tools.canRecordScreen() && (
              <Button variant="outlined" startIcon={<VideocamOutlined />} onClick={() => void record()}>
                Record Screen
              </Button>
            )}
          </Box>
          {!tools.canRecordScreen() && (
            <Typography variant="body2" color="textSecondary">
              To record your screen, use Chrome on a computer.
            </Typography>
          )}
          {problem && <Alert severity="error">{problem}</Alert>}
          {(picture || video) && (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: picture && video ? '1fr 1fr' : '1fr' },
                gap: 1.5,
              }}
            >
              {picture && (
                <Preview
                  title="Screenshot"
                  onRemove={() => remove('screenshot')}
                  onView={() => setViewing(true)}
                >
                  <img src={picture.url} alt="The page when the screenshot was taken" />
                </Preview>
              )}
              {video && (
                <Preview title="Screen Recording" onRemove={() => remove('recording')}>
                  <video src={video.url} controls aria-label="Your screen recording" />
                </Preview>
              )}
            </Box>
          )}
        </FormSection>
      </FormDialog>
      {picture && (
        <LargePicture
          open={viewing}
          title="Screenshot"
          url={picture.url}
          alt="The page when the screenshot was taken"
          onClose={() => setViewing(false)}
        />
      )}
    </>
  )
}

interface PreviewProps {
  title: string
  onRemove: () => void
  onView?: () => void
  children: ReactNode
}

function Preview({ title, onRemove, onView, children }: PreviewProps) {
  const button = (label: string, icon: ReactNode, action: () => void) => (
    <Tooltip title={label}>
      <IconButton aria-label={`${label} ${title.toLowerCase()}`} onClick={action}>
        {icon}
      </IconButton>
    </Tooltip>
  )
  return (
    <Box
      component="section"
      aria-label={title}
      sx={{
        minWidth: 0,
        border: 1,
        borderColor: 'st.line',
        borderRadius: `${radius.control}px`,
        overflow: 'hidden',
        '& img, & video': {
          display: 'block',
          width: '100%',
          maxHeight: layout.capturePreviewMaxHeight,
          objectFit: 'contain',
        },
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', pl: 1.5, pr: 0.5 }}>
        <Typography variant="subtitle1" component="h4" sx={{ flex: 1 }}>
          {title}
        </Typography>
        {onView && button('View', <VisibilityOutlined />, onView)}
        {button('Remove', <DeleteOutlined />, onRemove)}
      </Box>
      {children}
    </Box>
  )
}
