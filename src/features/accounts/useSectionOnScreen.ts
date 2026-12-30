import { useEffect, useRef, useState } from 'react'
import { headerBottom } from './stickyHeader'

/**
 * How far down the page a part's top has to come to count as the one being read: a third of the way, and
 * past the account's card while it stays at the top.
 */
const readLine = (main: HTMLElement, page: boolean) => {
  const third = main.getBoundingClientRect().top + Math.min(200, main.clientHeight / 3)
  return page ? Math.max(third, headerBottom(main) + 40) : third
}

/** How long a picked part stays lit while the page scrolls to it, which may stop short of it. */
const holdMs = 900

/**
 * The part of the page being read, out of `anchors` (element ids, in page order): the last one whose
 * top has scrolled past the read line. At the very bottom of the page, the last one, which may never
 * reach the line. One picked from the menu stays lit while the page scrolls to it. Off (undefined)
 * when `on` is false.
 *
 * `box` is what scrolls, when it isn't the page: null until it is there.
 */
export function useSectionOnScreen(anchors: string[], on: boolean, box?: HTMLElement | null) {
  const [onScreen, setOnScreen] = useState<string>()
  const heldUntil = useRef(0)
  const key = anchors.join(' ')
  useEffect(() => {
    const main = box === undefined ? document.querySelector('main') : box
    if (!main || !on || !key) return
    const ids = key.split(' ')
    function update() {
      if (Date.now() < heldUntil.current) return
      const line = readLine(main!, box === undefined)
      const present = ids.filter((id) => document.getElementById(id))
      let current = present[0]
      for (const id of present)
        if (document.getElementById(id)!.getBoundingClientRect().top <= line) current = id
      const atBottom = main!.scrollTop > 0 && main!.scrollTop + main!.clientHeight >= main!.scrollHeight - 4
      if (atBottom && present.length) current = present[present.length - 1]
      setOnScreen(current)
    }
    update()
    // The parts load after the menu does, and push each other down as they do.
    let frame = 0
    const changed = new MutationObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    })
    changed.observe(main, { childList: true, subtree: true })
    main.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      changed.disconnect()
      cancelAnimationFrame(frame)
      main.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [key, on, box])
  /** Lights a part the menu took you to, even when the page can't scroll it up to the read line. */
  function pick(anchor: string) {
    heldUntil.current = Date.now() + holdMs
    setOnScreen(anchor)
  }
  return [on ? onScreen : undefined, pick] as const
}

/** Scrolls the page to one of its parts and, when picked from the menu, puts the keyboard there. */
export function goToSection(anchor: string, { smooth = true, focus = true } = {}) {
  const part = document.getElementById(anchor)
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  part?.scrollIntoView?.({ behavior: smooth && !still ? 'smooth' : 'auto', block: 'start' })
  if (focus) part?.focus({ preventScroll: true })
}
