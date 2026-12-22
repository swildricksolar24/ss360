import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import Checkbox from '@mui/material/Checkbox'
import Switch from '@mui/material/Switch'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import { Fragment, memo, useId, useState } from 'react'
import type { Permission, RolePermissions } from '../../api/types'
import { areas, boxState, inMenu, isAlwaysInMenu, setInMenu, setPermission, type Area } from './permissions'

const columns: { action: Permission | 'all'; label: string }[] = [
  { action: 'all', label: 'All' },
  { action: 'read', label: 'Read' },
  { action: 'write', label: 'Write' },
  { action: 'delete', label: 'Delete' },
]

export interface PermissionGridProps {
  value: RolePermissions
  onChange: (value: RolePermissions) => void
}

/**
 * What a role can see and do. One row for each area of the portal; Accounts and Settings open to show
 * the features inside. An area's own checkboxes do the job of the live form's "Full access" switches.
 * Memoized, so typing a role's name beside it doesn't draw every checkbox again.
 */
export const PermissionGrid = memo(function PermissionGrid({ value, onChange }: PermissionGridProps) {
  const hintId = useId()
  const [opened, setOpened] = useState<string[]>([])
  const toggle = (label: string) =>
    setOpened((now) => (now.includes(label) ? now.filter((l) => l !== label) : [...now, label]))

  const boxes = (name: string, ids: string[]) =>
    columns.map(({ action, label }) => {
      const { checked, some, locked } = boxState(value, ids, action)
      return (
        <TableCell key={action} align="center">
          <Checkbox
            size="small"
            checked={checked}
            indeterminate={some}
            disabled={locked}
            onChange={() => onChange(setPermission(value, ids, action, !checked))}
            slotProps={{ input: { 'aria-label': `${name}: ${label}` } }}
          />
        </TableCell>
      )
    })

  const areaRow = (area: Area) => {
    const open = opened.includes(area.label)
    return (
      <TableRow>
        <TableCell component="th" scope="row" sx={{ typography: 'subtitle2' }}>
          {area.features.length > 1 ? (
            <ButtonBase
              onClick={() => toggle(area.label)}
              aria-expanded={open}
              sx={{ typography: 'subtitle2', borderRadius: 1, py: 0.5, pr: 0.5, textAlign: 'left' }}
            >
              <ChevronRightIcon
                fontSize="small"
                sx={{ ml: -0.5, transform: open ? 'rotate(90deg)' : 'none', transition: 'transform 150ms' }}
              />
              {area.label}
            </ButtonBase>
          ) : (
            area.label
          )}
        </TableCell>
        <TableCell align="center">
          <Switch
            size="small"
            color="secondary"
            checked={inMenu(value, area)}
            disabled={isAlwaysInMenu(area)}
            onChange={(event) => onChange(setInMenu(value, area, event.target.checked))}
            slotProps={{ input: { 'aria-label': `${area.label}: Display in Side Menu` } }}
          />
        </TableCell>
        {boxes(
          area.label,
          area.features.map((f) => f.id),
        )}
      </TableRow>
    )
  }

  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography id={hintId} variant="body2" color="textSecondary" sx={{ mb: 1 }}>
        Write and Delete include Read. Taking an area out of the side menu turns off everything in it.
      </Typography>
      <Table
        size="small"
        aria-label="Permissions"
        aria-describedby={hintId}
        sx={{ '& td, & th': { px: { xs: 0, sm: 1 } } }}
      >
        <TableHead>
          <TableRow>
            <TableCell>Area</TableCell>
            <TableCell align="center">Side menu</TableCell>
            {columns.map((c) => (
              <TableCell key={c.action} align="center">
                {c.label}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {areas.map((area) => (
            <Fragment key={area.label}>
              {areaRow(area)}
              {opened.includes(area.label) &&
                area.features.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell component="th" scope="row">
                      <Box sx={{ pl: { xs: 1, sm: 2.5 }, typography: 'body2' }}>{f.label}</Box>
                    </TableCell>
                    <TableCell />
                    {boxes(`${area.label}, ${f.label}`, [f.id])}
                  </TableRow>
                ))}
            </Fragment>
          ))}
        </TableBody>
      </Table>
    </Box>
  )
})
