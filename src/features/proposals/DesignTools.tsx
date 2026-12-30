import type { SvgIconComponent } from '@mui/icons-material'
import DeleteOutlined from '@mui/icons-material/DeleteOutlined'
import DownloadIcon from '@mui/icons-material/FileDownloadOutlined'
import UploadIcon from '@mui/icons-material/FileUploadOutlined'
import OpenInFull from '@mui/icons-material/OpenInFull'
import PlaceOutlined from '@mui/icons-material/PlaceOutlined'
import Box from '@mui/material/Box'
import FormHelperText from '@mui/material/FormHelperText'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import { useId, useState } from 'react'
import type { DesignLocation } from '../../api/types'
import { LargePicture } from '../../components/data'
import { FieldError, pickImage } from '../../components/form'
import { navIconButtonSx } from '../../layout/navItemSx'
import { DesignDrawing } from './DesignDrawing'
import { hasPicture, useDownloadDesign, type Design } from './designPicture'
import { SetLocationDialog } from './SetLocationDialog'

const maxKb = 5 * 1024

/** What can be changed about a design's picture, and what happens then. */
export interface DesignChanges {
  /** The site's own, to start from. */
  address: string
  onLocation: (location: DesignLocation) => void
  /** Null takes the uploaded picture off again. */
  onImage: (image: string | null) => void
}

export interface DesignToolsProps {
  design: Design
  /** Goes in the downloaded file's name. */
  fileName: string
  /** Left out once the proposal is settled: the design can then still be seen and downloaded. */
  changes?: DesignChanges
}

type Tool = [label: string, Icon: SvgIconComponent, onClick: () => void, offReason?: string]

/** The buttons under a design's picture, each in a box of its own. */
export function DesignTools({ design, fileName, changes }: DesignToolsProps) {
  const [open, setOpen] = useState<'large' | 'location' | null>(null)
  const [problem, setProblem] = useState<string>()
  const fileId = useId()
  const download = useDownloadDesign()
  const drawn = hasPicture(design)

  const tools: Tool[] = [
    [
      'Expand Design',
      OpenInFull,
      () => setOpen('large'),
      drawn || design.location ? undefined : 'There is no design to expand yet',
    ],
    ...(changes
      ? ([
          ['Set Location', PlaceOutlined, () => setOpen('location')],
          ['Upload Design', UploadIcon, () => document.getElementById(fileId)?.click()],
        ] satisfies Tool[])
      : []),
    [
      'Download Design',
      DownloadIcon,
      () => {
        setProblem(undefined)
        download(design, fileName).catch(() => setProblem("Couldn't download the design. Try again."))
      },
      drawn ? undefined : 'There is no design to download yet',
    ],
    ...(changes && design.image
      ? ([['Remove Picture', DeleteOutlined, () => changes.onImage(null)]] satisfies Tool[])
      : []),
  ]
  return (
    <>
      <Box role="group" aria-label="Design image" sx={{ display: 'flex', gap: 1 }}>
        {tools.map(([label, Icon, onClick, offReason]) => {
          const button = (
            <IconButton
              aria-label={label}
              disabled={Boolean(offReason)}
              onClick={onClick}
              sx={{ ...navIconButtonSx, flex: '1 1 0', minWidth: 0, p: 0, border: 1, borderColor: 'st.line' }}
            >
              <Icon fontSize="small" />
            </IconButton>
          )
          return offReason ? (
            // A button that's off can't show a tooltip itself.
            <Tooltip key={label} title={offReason} describeChild>
              <Box component="span" sx={{ flex: '1 1 0', display: 'flex' }}>
                {button}
              </Box>
            </Tooltip>
          ) : (
            <Tooltip key={label} title={label}>
              {button}
            </Tooltip>
          )
        })}
      </Box>
      {changes && (
        <input
          id={fileId}
          type="file"
          hidden
          accept=".jpg,.jpeg,.png"
          onChange={(event) => {
            const picked = event.target.files?.[0]
            event.target.value = ''
            if (!picked) return
            void pickImage(picked, maxKb).then((result) => {
              setProblem(result.problem)
              if (result.image) changes.onImage(result.image)
            })
          }}
        />
      )}
      {problem && (
        <FormHelperText error role="alert" sx={{ m: 0 }}>
          <FieldError>{problem}</FieldError>
        </FormHelperText>
      )}
      <LargePicture open={open === 'large'} title="Design" onClose={() => setOpen(null)}>
        <DesignDrawing design={design} large />
      </LargePicture>
      {open === 'location' && changes && (
        <SetLocationDialog
          location={design.location ?? { address: changes.address, x: 50, y: 50 }}
          onSave={(location) => {
            changes.onLocation(location)
            setOpen(null)
          }}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  )
}
