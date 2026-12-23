/** "roof.photos.zip" is "roof.photos" and ".zip". */
export function splitFileName(name: string): [name: string, extension: string] {
  const dot = name.lastIndexOf('.')
  return dot < 0 ? [name, ''] : [name.slice(0, dot), name.slice(dot)]
}

/** What to fix in a list of files that can be renamed, by position. Empty when all is well. */
export function fileNameErrors(files: readonly { name: string }[]): Record<number, string> {
  const errors: Record<number, string> = {}
  const used = new Set<string>()
  files.forEach(({ name }, i) => {
    const key = name.toLowerCase()
    if (!splitFileName(name)[0].trim()) errors[i] = 'Enter a file name'
    else if (used.has(key)) errors[i] = 'Another file has this name. Use a different one.'
    used.add(key)
  })
  return errors
}

/** "2.4 MB" */
export function formatSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`
  return `${bytes} B`
}
