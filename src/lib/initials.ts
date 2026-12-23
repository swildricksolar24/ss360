/** "DD" for Dana Dealer; one letter for a single word. */
export function initials(name: string) {
  const words = name.split(' ')
  return [words[0], words.length > 1 ? words.at(-1)! : '']
    .map((word) => word.charAt(0).toUpperCase())
    .join('')
}
