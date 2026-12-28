/** Typing in a field shouldn't fold a menu, so the menu keys ([ and ]) leave it alone. */
export const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
