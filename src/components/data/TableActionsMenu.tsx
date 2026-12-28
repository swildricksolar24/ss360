import DownloadIcon from '@mui/icons-material/FileDownloadOutlined'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import GridOnIcon from '@mui/icons-material/GridOnOutlined'
import MoreHorizIcon from '@mui/icons-material/MoreHoriz'
import ViewColumnIcon from '@mui/icons-material/ViewColumnOutlined'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import ListSubheader from '@mui/material/ListSubheader'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import { useId, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { ToolButton } from './TableTools'

/** Something that can be done to the checked rows, e.g. "Deactivate". */
export interface TableAction {
  label: string
  icon: ReactNode
  onSelect: () => void
  disabled?: boolean
}

export interface TableActionsMenuProps {
  /** How many rows are checked. Shown on the button. */
  selectedCount: number
  /** The page's own actions, above Download and Manage Columns. */
  actions?: TableAction[]
  /** Says why some of the page's actions are off, e.g. "Check one or more orders first". */
  actionsHint?: string
  onDownload: () => void
  downloadDisabled?: boolean
  /** Adds "Export To Excel" under Download, for the same rows. */
  onExportExcel?: () => void
  onManageColumns: () => void
  /** Never turns green or counts, and is only as wide as its words: for the tools over a table. */
  plain?: boolean
  /** Just an icon, for a tablet or phone. */
  compact?: boolean
}

/**
 * The "Actions" button at the end of a table's search row. It turns green and counts the checked
 * rows, and is always the same width so nothing beside it moves.
 */
export function TableActionsMenu({
  selectedCount,
  actions = [],
  actionsHint,
  onDownload,
  downloadDisabled = false,
  onExportExcel,
  onManageColumns,
  plain = false,
  compact = false,
}: TableActionsMenuProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const chosen = useRef<(() => void) | null>(null)
  const id = useId()

  // Runs once the menu has closed and focus is back on the button, so that a window opened by the
  // action returns focus there too.
  function choose(action: () => void) {
    chosen.current = action
    setAnchor(null)
  }

  const items: TableAction[] = [
    {
      label: 'Download',
      icon: <DownloadIcon fontSize="small" />,
      onSelect: onDownload,
      disabled: downloadDisabled,
    },
    ...(onExportExcel
      ? [
          {
            label: 'Export To Excel',
            icon: <GridOnIcon fontSize="small" />,
            onSelect: onExportExcel,
            disabled: downloadDisabled,
          },
        ]
      : []),
    { label: 'Manage Columns', icon: <ViewColumnIcon fontSize="small" />, onSelect: onManageColumns },
  ]
  const item = (a: TableAction) => (
    <MenuItem key={a.label} disabled={a.disabled} onClick={() => choose(a.onSelect)}>
      <ListItemIcon>{a.icon}</ListItemIcon>
      <ListItemText>{a.label}</ListItemText>
    </MenuItem>
  )

  const menuButton = {
    id: `${id}-button`,
    'aria-haspopup': 'menu' as const,
    'aria-expanded': anchor !== null,
    'aria-controls': anchor ? `${id}-menu` : undefined,
    onClick: (e: MouseEvent<HTMLElement>) => setAnchor(e.currentTarget),
  }

  return (
    <>
      {plain ? (
        <ToolButton
          label="Actions"
          icon={<MoreHorizIcon fontSize="small" />}
          compact={compact}
          {...menuButton}
        />
      ) : (
        <Button
          id={`${id}-button`}
          variant={selectedCount > 0 ? 'contained' : 'outlined'}
          endIcon={<KeyboardArrowDownIcon />}
          aria-haspopup="menu"
          aria-expanded={anchor !== null}
          aria-controls={anchor ? `${id}-menu` : undefined}
          onClick={(e) => setAnchor(e.currentTarget)}
          sx={{ width: 140, ml: 'auto', displayPrint: 'none' }}
        >
          {selectedCount > 0 ? `Actions (${selectedCount})` : 'Actions'}
        </Button>
      )}
      <Menu
        id={`${id}-menu`}
        anchorEl={anchor}
        open={anchor !== null}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          list: {
            'aria-labelledby': `${id}-button`,
            'aria-describedby': actionsHint ? `${id}-hint` : undefined,
          },
          transition: {
            onExited: () => {
              chosen.current?.()
              chosen.current = null
            },
          },
        }}
      >
        {actionsHint && (
          <ListSubheader role="presentation" id={`${id}-hint`} sx={{ typography: 'body2', py: 1 }}>
            {actionsHint}
          </ListSubheader>
        )}
        {actions.map(item)}
        {actions.length > 0 && <Divider />}
        {items.map(item)}
      </Menu>
    </>
  )
}
