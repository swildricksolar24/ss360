/** Saves a file through the browser's download. */
export function downloadFile(fileName: string, file: Blob) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
  // Not at once: some browsers are still reading the file.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
