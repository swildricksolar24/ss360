import { useTheme } from '@mui/material/styles'
import type { DesignLocation, PanelOrientation } from '../../api/types'
import { downloadFile } from '../../lib/download'
import { size } from '../../theme'

/** How many panels an array has, and which way they're turned. */
export interface DrawnArray {
  qty: number
  landscape: boolean
}
export const drawnArrays = (
  arrays: { qty: number | string; orientation?: PanelOrientation }[],
): DrawnArray[] =>
  arrays
    .map((a) => ({ qty: Number(a.qty) || 0, landscape: a.orientation === 'Landscape' }))
    .filter((a) => a.qty > 0)

/** A panel's long side is this many times its short one. */
const long = 5 / 3
export const panelWidth = ({ landscape }: DrawnArray, short: number) => (landscape ? short * long : short)

/** A proposal's design, as its panel shows it. */
export interface Design {
  arrays: DrawnArray[]
  /** An uploaded picture, as a data URL. It shows in place of the drawing. */
  image?: string | null
  location?: DesignLocation | null
}

/** How many panels wide an array is drawn: up to three rows deep, as on a roof. */
export const arrayColumns = (qty: number) => Math.ceil(qty / Math.min(3, Math.ceil(qty / 4)))

/** There's a picture to download: an uploaded one, or panels to draw. */
export const hasPicture = ({ image, arrays }: Design) => Boolean(image) || arrays.length > 0

async function draw(arrays: DrawnArray[], colors: { background: string; panel: string }) {
  const gap = 2
  const space: number = size.solarPanelLarge
  const blocks = arrays.map((array) => {
    const { qty, landscape } = array
    const width = panelWidth(array, space)
    const height = landscape ? space : space * long
    const columns = arrayColumns(qty)
    const rows = Math.ceil(qty / columns)
    return { qty, columns, width, height, w: columns * (width + gap) - gap, h: rows * (height + gap) - gap }
  })
  const canvas = document.createElement('canvas')
  canvas.width = blocks.reduce((sum, b) => sum + b.w + space, space)
  canvas.height = Math.max(...blocks.map((b) => b.h)) + 2 * space
  const paint = canvas.getContext('2d')
  if (!paint) throw new Error('This browser can’t draw pictures')
  paint.fillStyle = colors.background
  paint.fillRect(0, 0, canvas.width, canvas.height)
  paint.fillStyle = colors.panel
  let left = space
  for (const { qty, columns, width, height, w, h } of blocks) {
    const top = (canvas.height - h) / 2
    for (let i = 0; i < qty; i++)
      paint.fillRect(
        left + (i % columns) * (width + gap),
        top + Math.floor(i / columns) * (height + gap),
        width,
        height,
      )
    left += w + space
  }
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Nothing was drawn')))),
  )
}

/** An uploaded picture's data URL, back as the file it was. */
function fileOf(image: string) {
  const [head, data] = image.split(',')
  const type = head.slice('data:'.length).split(';')[0]
  return new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type })
}

/** Saves the design to the computer as a picture. `name` goes in the file's name. */
export function useDownloadDesign() {
  const { palette } = useTheme()
  return async (design: Design, name: string) => {
    const file = design.image
      ? fileOf(design.image)
      : await draw(design.arrays, { background: palette.st.selected, panel: palette.secondary.main })
    downloadFile(`${name}-design.${file.type === 'image/jpeg' ? 'jpg' : 'png'}`, file)
  }
}
