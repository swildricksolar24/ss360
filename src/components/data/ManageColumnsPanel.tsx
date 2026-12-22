import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type Modifier,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import AcUnitIcon from '@mui/icons-material/AcUnit'
import CloseIcon from '@mui/icons-material/Close'
import DragIndicatorIcon from '@mui/icons-material/DragIndicator'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Drawer from '@mui/material/Drawer'
import FormControlLabel from '@mui/material/FormControlLabel'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { useId, useState } from 'react'
import { layout, shadow } from '../../theme'
import type { ColumnSetting } from './useColumnSettings'

const upAndDownOnly: Modifier = ({ transform }) => ({ ...transform, x: 0 })

interface RowProps {
  setting: ColumnSetting
  label: string
  /** The last column showing can't be hidden, or the table would be empty. */
  locked: boolean
  onChange: (change: Partial<ColumnSetting>) => void
}

function ColumnRow({ setting, label, locked, onChange }: RowProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: setting.id })
  const freeze = setting.frozen ? `Unfreeze ${label}` : `Freeze ${label}`
  return (
    <Box
      component="li"
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      sx={{
        display: 'flex',
        alignItems: 'center',
        borderBottom: 1,
        borderColor: 'divider',
        bgcolor: isDragging ? 'st.hover' : 'background.paper',
        position: 'relative',
        zIndex: isDragging ? 1 : 0,
      }}
    >
      <IconButton
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Move ${label}`}
        sx={{ cursor: isDragging ? 'grabbing' : 'grab', touchAction: 'none' }}
      >
        <DragIndicatorIcon fontSize="small" />
      </IconButton>
      <FormControlLabel
        control={
          <Checkbox
            size="small"
            checked={setting.visible}
            disabled={locked}
            onChange={(e) => onChange({ visible: e.target.checked })}
          />
        }
        label={label}
        sx={{ flex: 1, m: 0 }}
      />
      <Tooltip title={freeze}>
        <IconButton
          aria-label={freeze}
          color={setting.frozen ? 'secondary' : 'default'}
          onClick={() => onChange({ frozen: !setting.frozen })}
          // Columns don't freeze on phones, where they would fill the screen.
          sx={{
            display: { xs: 'none', sm: 'inline-flex' },
            bgcolor: setting.frozen ? 'st.selected' : undefined,
          }}
        >
          <AcUnitIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Box>
  )
}

export interface ManageColumnsPanelProps {
  open: boolean
  /** Column names by id. */
  labels: Record<string, string>
  settings: ColumnSetting[]
  defaults: ColumnSetting[]
  onApply: (settings: ColumnSetting[]) => void
  onClose: () => void
}

/** Slide-in panel to show, hide, reorder and freeze a table's columns. Nothing changes until Apply. */
export function ManageColumnsPanel({ open, onClose, ...rest }: ManageColumnsPanelProps) {
  const [dragging, setDragging] = useState(false)
  const titleId = useId()

  // While a column is being dragged, Escape puts it back instead of closing the panel. The drawer
  // keeps the key press to itself, so it's passed on to the drag, which listens on the document.
  function close(_: object, reason: string) {
    if (!dragging) onClose()
    else if (reason === 'escapeKeyDown')
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape' }))
  }

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={close}
      slotProps={{
        paper: {
          role: 'dialog',
          'aria-modal': true,
          'aria-labelledby': titleId,
          sx: {
            width: layout.sidePanelWidth,
            maxWidth: '100%',
            boxShadow: shadow.panel,
            backgroundImage: 'none',
          },
        },
      }}
    >
      {/* Mounted fresh each time it opens, so a cancelled change is forgotten. */}
      <PanelBody titleId={titleId} onClose={onClose} onDragging={setDragging} {...rest} />
    </Drawer>
  )
}

function PanelBody({
  titleId,
  labels,
  settings,
  defaults,
  onApply,
  onClose,
  onDragging,
}: Omit<ManageColumnsPanelProps, 'open'> & { titleId: string; onDragging: (dragging: boolean) => void }) {
  const [draft, setDraft] = useState(settings)
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const visibleCount = draft.filter((s) => s.visible).length
  const place = (id: string | number) =>
    `position ${draft.findIndex((s) => s.id === id) + 1} of ${draft.length}`
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${labels[active.id]}, ${place(active.id)}.`,
    onDragOver: ({ active, over }) => (over ? `${labels[active.id]} moved to ${place(over.id)}.` : undefined),
    onDragEnd: ({ active, over }) => `${labels[active.id]} dropped at ${place((over ?? active).id)}.`,
    onDragCancel: ({ active }) => `Move cancelled. ${labels[active.id]} is back at ${place(active.id)}.`,
  }

  function drop({ active, over }: DragEndEvent) {
    onDragging(false)
    if (!over || active.id === over.id) return
    setDraft((d) =>
      arrayMove(
        d,
        d.findIndex((s) => s.id === active.id),
        d.findIndex((s) => s.id === over.id),
      ),
    )
  }

  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', pl: 2.5, pr: 1.5, pt: 2 }}>
        <Typography id={titleId} variant="h2" sx={{ flex: 1 }}>
          Manage Columns
        </Typography>
        <IconButton aria-label="Close" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </Box>
      <Typography variant="body2" color="textSecondary" sx={{ px: 2.5, pt: 0.5, pb: 1.5 }}>
        Check a column to show it, or drag to reorder.
        <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
          {' '}
          Frozen columns stay on the left when the table scrolls sideways.
        </Box>
      </Typography>
      <Box
        component="ul"
        sx={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', listStyle: 'none', m: 0, px: 1.5, py: 0 }}
      >
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[upAndDownOnly]}
          accessibility={{
            announcements,
            screenReaderInstructions: {
              draggable:
                'To move a column, press Space, use the arrow keys, then press Space again to drop it or Escape to cancel.',
            },
          }}
          onDragStart={() => onDragging(true)}
          onDragCancel={() => onDragging(false)}
          onDragEnd={drop}
        >
          <SortableContext items={draft} strategy={verticalListSortingStrategy}>
            {draft.map((s) => (
              <ColumnRow
                key={s.id}
                setting={s}
                label={labels[s.id]}
                locked={s.visible && visibleCount === 1}
                onChange={(change) =>
                  setDraft((d) => d.map((x) => (x.id === s.id ? { ...x, ...change } : x)))
                }
              />
            ))}
          </SortableContext>
        </DndContext>
      </Box>
      <Box sx={{ display: 'flex', gap: 1, p: 2, borderTop: 1, borderColor: 'divider' }}>
        <Button color="info" onClick={() => setDraft(defaults)} sx={{ mr: 'auto', px: 1 }}>
          Reset to default
        </Button>
        <Button variant="outlined" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={() => {
            onApply(draft)
            onClose()
          }}
        >
          Apply
        </Button>
      </Box>
    </>
  )
}
