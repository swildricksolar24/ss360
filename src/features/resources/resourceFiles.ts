import type { Resource } from '../../api/types'
import { downloadFile } from '../../lib/download'

/** As on the live portal: documents and spreadsheets only download, and videos only play. */
export const canView = (r: Resource) => r.fileFormat !== 'Document' && r.fileFormat !== 'Spreadsheet'
export const canDownload = (r: Resource) => r.fileFormat !== 'Video'

/** The prototype has no real files, so this saves a short note in the file's place. */
export function downloadResource(resource: Resource): string {
  const fileName = `${resource.title.replace(/[\\/:*?"<>|]+/g, ' ')} (sample).txt`
  const note = `Sample file from the Solar Suite 360 prototype.\r\nThe real "${resource.title}" (${resource.fileFormat}) will download here once the portal is connected.\r\n`
  downloadFile(fileName, new Blob([note], { type: 'text/plain;charset=utf-8' }))
  return fileName
}
