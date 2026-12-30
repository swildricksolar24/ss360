import UploadFileOutlined from '@mui/icons-material/UploadFileOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import type { ChangeEvent } from 'react'
import { focusRing, visuallyHiddenSx } from './fieldLayout'
import { pickImage } from './pickImage'

export interface ImageButtonProps {
  /** Names the button and its file input, e.g. "Upload Logo". */
  label: string
  maxKb: number
  /** Gets the picture as a data URL. Prototype only: it is never uploaded anywhere. */
  onPick: (image: string) => void
  /** Why a file was turned down, or undefined once one is fine. */
  onProblem: (problem: string | undefined) => void
  describedBy?: string
}

/** Picks one JPG or PNG from the computer. */
export function ImageButton({ label, maxKb, onPick, onProblem, describedBy }: ImageButtonProps) {
  async function pick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const { image, problem } = await pickImage(file, maxKb)
    onProblem(problem)
    if (image) onPick(image)
  }
  return (
    <Button
      component="label"
      variant="outlined"
      startIcon={<UploadFileOutlined />}
      sx={(theme) => ({ position: 'relative', '&:has(input:focus-visible)': focusRing(theme) })}
      // The file input inside takes the keyboard.
      tabIndex={-1}
    >
      {label}
      <Box
        component="input"
        type="file"
        accept=".jpg,.jpeg,.png"
        aria-label={label}
        aria-describedby={describedBy}
        onChange={(event: ChangeEvent<HTMLInputElement>) => void pick(event)}
        sx={visuallyHiddenSx}
      />
    </Button>
  )
}
