import IconButton, { type IconButtonProps } from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import type { ReactNode } from 'react'
import { radius, size } from '../theme'

export interface MenuToolProps extends Omit<IconButtonProps, 'children'> {
  label: string
  /** Shown on hover. The label, unless there is more to say. */
  hint?: string
  children: ReactNode
  /** For a tool that is a link: where it goes. */
  to?: string
  component?: React.ElementType
}

/** An icon button in one of the left menus. Its name shows on hover and keyboard focus. */
export function MenuTool({ label, hint = label, children, sx, ...props }: MenuToolProps) {
  return (
    <Tooltip title={hint} placement="right">
      <IconButton
        aria-label={label}
        {...props}
        sx={{
          position: 'relative',
          width: size.control,
          height: size.control,
          borderRadius: `${radius.card}px`,
          color: 'st.muted',
          '&:hover, &[aria-expanded="true"][aria-haspopup]': { bgcolor: 'st.selected' },
          '&.active': { bgcolor: 'st.selected', color: 'secondary.main' },
          ...sx,
        }}
      >
        {children}
      </IconButton>
    </Tooltip>
  )
}
