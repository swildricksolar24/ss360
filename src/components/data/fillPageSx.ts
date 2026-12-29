import { layout } from '../../theme'

/**
 * Put on a page that fills the window, with `data-fill-page` on the same element: the app's <main>
 * then lays it out as a column so the page takes the room left under the breadcrumb, down to the
 * bottom of the window like the side menus. A <DataTable fillHeight> in it keeps its heading, tools and
 * column headings in place and only the rows scroll, on a phone too. For <ListPage> and an account's
 * Site List.
 */
export const fillPageSx = {
  flex: '1 1 0',
  minHeight: layout.listPageMinHeight,
  // Runs over the page's bottom padding, to end where the side menus end.
  mb: 'calc(-1 * var(--page-pad-bottom, 0px))',
  '@media print': { flex: 'none', mb: 0 },
} as const

/** The attribute that goes with `fillPageSx`. */
export const fillPageAttribute = { 'data-fill-page': '' }
