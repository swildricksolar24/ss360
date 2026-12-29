import type { AccountFile, Site } from '../../api/types'

/** A file's kind, from its name: "PDF", "JPG"... */
export function fileKind(file: Pick<AccountFile, 'name'>) {
  const ext = file.name.match(/\.([a-z0-9]+)$/i)?.[1]
  return ext ? ext.toUpperCase() : 'File'
}

/** Kinds shown as a picture rather than a page. */
export const isPicture = (file: Pick<AccountFile, 'name'>) =>
  ['JPG', 'JPEG', 'PNG', 'HEIC', 'GIF'].includes(fileKind(file))

/** The site a file is on, in words. */
export function fileFor(file: Pick<AccountFile, 'siteNumber'>, sites: readonly Site[]) {
  const site = file.siteNumber && sites.find((s) => s.siteNumber === file.siteNumber)
  return site ? `Site ${site.siteNumber} · ${site.address.split(',')[0]}` : 'Whole account'
}
