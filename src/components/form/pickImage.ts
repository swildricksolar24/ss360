const read = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('The file could not be read'))
    reader.readAsDataURL(file)
  })

const sizeName = (kb: number) => (kb >= 1024 ? `${kb / 1024} MB` : `${kb} KB`)

/** Reads a JPG or PNG as a data URL, or says why it can't. Prototype only: it is never uploaded anywhere. */
export async function pickImage(
  file: File,
  maxKb: number,
): Promise<{ image: string; problem?: undefined } | { image?: undefined; problem: string }> {
  if (!['image/jpeg', 'image/png'].includes(file.type)) return { problem: 'Pick a JPG or PNG picture' }
  if (file.size > maxKb * 1024) return { problem: `Pick a picture of ${sizeName(maxKb)} or less` }
  try {
    return { image: await read(file) }
  } catch {
    return { problem: "Couldn't open that file. Try another one." }
  }
}
