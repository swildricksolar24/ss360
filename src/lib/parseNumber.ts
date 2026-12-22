/** Reads a typed number, like "1,250.50". null when empty, NaN when it isn't a number. */
export function parseNumber(text: string): number | null {
  const plain = text.trim().replace(/,/g, '')
  if (!plain) return null
  return /^\d+(\.\d+)?$/.test(plain) ? Number(plain) : NaN
}
