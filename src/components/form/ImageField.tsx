import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import FormControl from '@mui/material/FormControl'
import FormHelperText from '@mui/material/FormHelperText'
import FormLabel from '@mui/material/FormLabel'
import { useId, useState, type ReactNode } from 'react'
import { radius, size } from '../../theme'
import { FieldError } from './FieldError'
import { FieldLabel } from './FieldLabel'
import { ImageButton } from './ImageButton'
import { legendSx } from './fieldLayout'

export interface ImageFieldProps {
  label: string
  /** The button, e.g. "Upload Logo". */
  uploadLabel: string
  /** The picture's address, or null for none. */
  value: string | null
  onChange: (image: string | null) => void
  maxKb: number
  /** File types and best size, e.g. "JPG or PNG, up to 500 KB." */
  helperText: ReactNode
  /** Shown while there is no picture. */
  empty: ReactNode
  /** 'round' for a person, 'wide' for a logo. */
  shape: 'round' | 'wide'
}

/** One picture: what it is now, a button to change it, and one to remove it. */
export function ImageField({
  label,
  uploadLabel,
  value,
  onChange,
  maxKb,
  helperText,
  empty,
  shape,
}: ImageFieldProps) {
  const id = useId()
  const [problem, setProblem] = useState<string>()
  const wide = shape === 'wide'
  return (
    <FormControl component="fieldset" error={Boolean(problem)} sx={{ gridColumn: '1 / -1', minWidth: 0 }}>
      <FormLabel component="legend" sx={legendSx}>
        <FieldLabel label={label} required={false} />
      </FormLabel>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
        <Box
          sx={{
            width: wide ? size.logoPreviewWidth : size.photo,
            maxWidth: '100%',
            height: size.photo,
            display: 'grid',
            placeItems: 'center',
            overflow: 'hidden',
            border: 1,
            borderColor: 'st.line',
            borderRadius: wide ? `${radius.card}px` : '50%',
            color: 'text.secondary',
            typography: 'body2',
          }}
        >
          {value ? (
            <Box
              component="img"
              src={value}
              alt={`${label} now`}
              sx={{ width: '100%', height: '100%', objectFit: wide ? 'contain' : 'cover', p: wide ? 1 : 0 }}
            />
          ) : (
            empty
          )}
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          <ImageButton
            label={uploadLabel}
            maxKb={maxKb}
            onPick={onChange}
            onProblem={setProblem}
            describedBy={`${id}-hint`}
          />
          {value && (
            <Button
              variant="text"
              color="inherit"
              aria-label={`Remove ${label.toLowerCase()}`}
              onClick={() => onChange(null)}
            >
              Remove
            </Button>
          )}
        </Box>
      </Box>
      <FormHelperText id={`${id}-hint`} sx={{ mx: 0, mt: 0.75, typography: 'body2' }}>
        {problem ? <FieldError>{problem}</FieldError> : helperText}
      </FormHelperText>
    </FormControl>
  )
}
