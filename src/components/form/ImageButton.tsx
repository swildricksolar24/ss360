import UploadFileOutlined from '@mui/icons-material/UploadFileOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import type { ChangeEvent } from 'react'
import { focusRing, visuallyHiddenSx } from './fieldLayout'

export interface ImageButtonProps {
  /** Names the button and its file input, e.g. "Upload logo". */
  label: string
  maxKb: number
  /** Gets the picture as a data URL. Prototype only: it is never uploaded anywhere. */
  onPick: (image: string) => void
  /** Why a file was turned down, or undefined once one is fine. */
  onProblem: (problem: string | undefined) => void
  describedBy?: string
}

const read = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('The file could not be read'))
    reader.readAsDataURL(file)
  })

const sizeName = (kb: number) => (kb >= 1024 ? `${kb / 1024} MB` : `${kb} KB`)

/** Picks one JPG or PNG from the computer. */
export function ImageButton({ label, maxKb, onPick, onProblem, describedBy }: ImageButtonProps) {
  async function pick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png'].includes(file.type)) return onProblem('Pick a JPG or PNG picture')
    if (file.size > maxKb * 1024) return onProblem(`Pick a picture of ${sizeName(maxKb)} or less`)
    try {
      const image = await read(file)
      onProblem(undefined)
      onPick(image)
    } catch {
      onProblem("Couldn't open that file. Try another one.")
    }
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
