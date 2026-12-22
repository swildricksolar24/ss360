/** Whether some text holds a full US phone number, however it is written. */
export const isPhone = (text: string) => text.replace(/\D/g, '').length === 10

/** A full phone number the way the portal shows it, e.g. "(602) 555-0101". Anything else stays as it is. */
export function formatPhone(text: string) {
  const digits = text.replace(/\D/g, '')
  return isPhone(text) ? `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}` : text.trim()
}
