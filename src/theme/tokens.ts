/**
 * Design tokens: Round 12 of the Solar Suite 360 design canvas
 * ("merged logo, dark green in dark mode", option A, green tile).
 * Source: https://claude.ai/artifact/1jjdPhJriJt33HQBdsWUwj, page "Round 12", read on 2026-12-21.
 *
 * Never hard-code a color, font, radius or shadow in a component: import from `src/theme`,
 * or use the theme's palette paths (e.g. `st.rail`) so light and dark mode both work.
 */

/** One color scheme. Names follow the canvas's CSS variables (in brackets). */
export interface SchemeColors {
  /** Background of the top bar and sign-in screens [--bg]. */
  bg: string
  /** Not in Round 12: the area behind each page's tables and cards, set apart from the menu and tables. */
  page: string
  /** Left menu background [--rail]. */
  rail: string
  /** Second-level panel background [--rail2]. */
  panel: string
  /** Cards, inputs and tables [--sf]. */
  surface: string
  /** Not in Round 12: menus and lists that open over a card. A step lighter in dark mode, where a shadow can't be seen. */
  raised: string
  /** Main text [--ink]. */
  ink: string
  /** Secondary text: menu items, card details [--soft]. */
  soft: string
  /** Muted text: labels, meta, hints [--mut]. */
  muted: string
  /** Borders and dividers [--line]. */
  line: string
  /** Not in Round 12: around fields and outlined buttons. The same as `line` in light mode, clearer in dark. */
  fieldLine: string
  /** Selected menu item, quiet green tint [--on]. */
  selected: string
  /** Neutral chip and notice background [--pill]. */
  pill: string
  /** Primary button fill [--p]. */
  primary: string
  /** Primary button hover [--phov]. */
  primaryHover: string
  /** Text on the primary button [--pink]. */
  onPrimary: string
  /** Green used for links, selected text and "in progress" chips [--blue]. */
  accent: string
  /** Green chip background [--bbg]. */
  accentBg: string
  /** Green border on hover and on picked items [--bln]. */
  accentLine: string
  /** Not in Round 12: a table's Total row, a step darker than `page` so it doesn't look like a gap. */
  total: string
  /** Not in Round 12: the strip behind a table's search and buttons, when they share its card. */
  toolStrip: string
  /** Not in Round 12: the dark green outline around an account's detail cards and tables, so they stand out. */
  cardOutline: string
  /** Orange text for "waiting" and "needs you" [--org]. */
  warn: string
  /** Orange chip background [--obg]. */
  warnBg: string
  /** Orange border [--oln]. */
  warnLine: string
  /** Not in Round 12: red for errors and problem states (see docs/design-decisions.md). */
  error: string
  /** Not in Round 12: red chip background. */
  errorBg: string
  /** Row and button hover [--hov]. */
  hover: string
  /** Not in Round 12: the words on a button that is off. MUI's own in light mode, clearer in dark. */
  disabled: string
  /** Focus ring [--acc]. */
  focus: string
  /** Dimmed backdrop behind side panels [--scrim]. */
  scrim: string
  /** "360" in the logo. */
  logo360: string
  /** Not in Round 12: the logo's orange, for the one button that is the step to take now (Generate Plans). */
  callToAction: string
  callToActionHover: string
  /** Not in Round 12: dark, as white is too faint on the orange. */
  onCallToAction: string
}

export const color: {
  light: SchemeColors
  dark: SchemeColors
  brand: { green: string; orange: string; cream: string }
} = {
  light: {
    bg: '#f6f6f4',
    page: '#dde6e1',
    rail: '#f6f6f4',
    panel: '#ffffff',
    surface: '#ffffff',
    raised: '#ffffff',
    ink: '#121319',
    soft: '#313b51',
    muted: '#5b6170',
    line: '#e5e3df',
    fieldLine: '#e5e3df',
    selected: '#e6eeea',
    pill: '#efeeea',
    primary: '#015030',
    primaryHover: '#013d25',
    onPrimary: '#ffffff',
    accent: '#015030',
    accentBg: '#e6eeea',
    accentLine: '#a9c7b9',
    total: '#c8d9d0',
    toolStrip: '#eef3f0',
    cardOutline: '#015030',
    warn: '#a85200',
    warnBg: '#fdf0e3',
    warnLine: '#f0be8e',
    error: '#b42318',
    errorBg: '#fdecea',
    hover: '#eef4f1',
    disabled: 'rgba(0, 0, 0, 0.26)',
    focus: '#015030',
    scrim: 'rgba(18, 19, 25, 0.3)',
    logo360: '#d96a00',
    callToAction: '#f89839',
    callToActionHover: '#ea8522',
    onCallToAction: '#121319',
  },
  // Not Round 12's near-black, which was hard to read: a soft charcoal with a little green. As in light
  // mode, what lies on top is lighter: the page, then the menus, then cards.
  dark: {
    bg: '#242b27',
    page: '#202623',
    rail: '#29302c',
    panel: '#2d3531',
    surface: '#333c37',
    raised: '#3e4843',
    ink: '#f1f5f2',
    soft: '#dbe3de',
    muted: '#c1ccc6',
    line: '#4b5650',
    fieldLine: '#7a8a82',
    selected: '#285843',
    pill: '#48544e',
    primary: '#1a8156',
    primaryHover: '#1b8558',
    onPrimary: '#ffffff',
    accent: '#bfe4cf',
    accentBg: '#285843',
    accentLine: '#5b9d7d',
    total: '#3a5547',
    toolStrip: '#2a322e',
    // Lighter than the button green, which would sink into the dark page.
    cardOutline: '#529675',
    warn: '#ffc182',
    warnBg: '#523b21',
    warnLine: '#a87038',
    error: '#ffb0a8',
    errorBg: '#5a2f2b',
    hover: '#3c4641',
    disabled: 'rgba(255, 255, 255, 0.5)',
    focus: '#f1f5f2',
    scrim: 'rgba(0, 0, 0, 0.6)',
    logo360: '#f89839',
    callToAction: '#f89839',
    callToActionHover: '#ffab57',
    onCallToAction: '#121319',
  },
  /** Fixed brand colors that don't change with the mode: the logo tile and its sun. */
  brand: { green: '#015030', orange: '#f89839', cream: '#f7f3ea' },
}

/** Everything in the app, the logo's lettering too. Round 12 has Inter and Montserrat; Geist replaced both on 2026-12-30. */
export const fontFamily = '"Geist", "Segoe UI", system-ui, sans-serif'

/** The three weights in use. Nothing is bolder than semibold. */
export const fontWeight = { regular: 400, medium: 500, semibold: 600 } as const

/** The sizes in use: pick one of these, never one in between. Smaller than Round 12's (16, 18 and 28), to fit more on a laptop. */
export const fontSize = { badge: 11, caption: 12, small: 14, section: 16, title: 24 } as const

/** A finger instead of a mouse: buttons stay 44px tall, and fields 16px, as an iPhone zooms in on smaller ones. */
export const touch = '@media (pointer: coarse)'

const { regular, medium, semibold } = fontWeight

/** Text styles, all in Geist. Line heights are unitless multipliers unless given in px. */
export const textStyle = {
  /** Page title: "Good afternoon", "Accounts". */
  pageTitle: { fontSize: fontSize.title, fontWeight: semibold, lineHeight: '30px', letterSpacing: '-0.03em' },
  /** Section title: "Needs you", "Proposal". */
  sectionTitle: {
    fontSize: fontSize.section,
    fontWeight: semibold,
    lineHeight: '22px',
    letterSpacing: '-0.015em',
  },
  /** Big number on a count card. */
  number: { fontSize: fontSize.title, fontWeight: semibold, lineHeight: '30px', letterSpacing: '-0.03em' },
  /** Card and row title. */
  itemTitle: { fontSize: fontSize.small, fontWeight: semibold, lineHeight: '20px' },
  body: { fontSize: fontSize.small, fontWeight: regular, lineHeight: '20px' },
  bodyStrong: { fontSize: fontSize.small, fontWeight: semibold, lineHeight: '20px' },
  /** Card details, meta lines and table cells. */
  small: { fontSize: fontSize.small, fontWeight: regular, lineHeight: '20px' },
  /** Field labels and count-card labels. */
  label: { fontSize: fontSize.small, fontWeight: semibold, lineHeight: '20px' },
  /** Table headings, dl terms and the profile card's second line. */
  tiny: { fontSize: fontSize.caption, fontWeight: medium, lineHeight: '16px' },
  /**
   * Not in Round 12, and the one exception to the sizes above: tables with too many columns for
   * normal text. Grows with the table, from 9px when it's 735px wide to 10.5px at 990px and 12px on
   * big screens.
   */
  fitTable: { fontSize: 'clamp(9px, calc(0.586cqi + 4.69px), 12px)', lineHeight: 1.4 },
  /** The same tables on tablets and phones, where they scroll sideways instead. */
  fitTableNarrow: { fontSize: fontSize.caption },
  chip: { fontSize: fontSize.caption, fontWeight: semibold, lineHeight: '20px' },
  /** Not in Round 12: the number in a notification badge. */
  badge: { fontSize: fontSize.badge, fontWeight: semibold, lineHeight: 1 },
  /**
   * Not in Round 12: a group heading in the side menus ("Customer"), from House Cue. The same size and
   * title case as the menu's items, as the user asked; bolder and grey to mark it as a heading.
   */
  menuHeading: { fontSize: fontSize.small, fontWeight: semibold, lineHeight: 1.2 },
  /** Not in Round 12: a section's name inside a table ("PAYMENT"), in capitals to set it apart from the rows. */
  groupLabel: {
    fontSize: fontSize.caption,
    fontWeight: semibold,
    lineHeight: '20px',
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
  },
  /** Buttons, tabs and side menu items. */
  button: { fontSize: fontSize.small, fontWeight: medium, lineHeight: 1.2 },
} as const

/** Corners: cards and panels 10, buttons, inputs and menu items 8, chips round. */
export const radius = { control: 8, card: 10, pill: 999 } as const

/** Round 12 cards are flat (border only); only the slide-in panel casts a shadow. */
export const shadow = {
  panel: '-16px 0 48px rgba(17, 21, 27, 0.14)',
  /** Not in Round 12: the chat window, which floats over the page. */
  floating: '0 12px 40px rgba(17, 21, 27, 0.22)',
  /** Not in Round 12: the left menu while it lies open over the page ("Expand on hover"). */
  menuPeek: '16px 0 48px rgba(17, 21, 27, 0.14)',
} as const

/** Control sizes. Round 12's are 44px and 48px for inputs; these are for a mouse, and `touchControl` for a finger. */
export const size = {
  /** Not in Round 12: the dot on the folded site switch when another site needs you. */
  dot: 8,
  control: 32,
  touchControl: 44,
  touchControlSmall: 40,
  icon: 20,
  iconSmall: 18,
  /** Not in Round 12: the phone type beside each number in Add Account. */
  phoneTypeWidth: 180,
  /** Not in Round 12: how wide a form window's step line grows, so its steps stay close together. */
  formStepsWidth: 320,
  /** Not in Round 12: the map on the proposal workspace layout (Figma "Creating Proposal - 2.0"). */
  proposalMapHeight: 260,
  /** Not in Round 12: the map preview under the property address in Add Account. */
  mapPreviewHeight: 168,
  controlSmall: 28,
  /** Not in Round 12: the green top of a plan, with its name and its status under it. */
  planTop: 56,
  input: 36,
  /** Not in Round 12: list table rows, with room for one to three lines of text. */
  tableRow: 32,
  tableRowTwoLines: 46,
  tableRowThreeLines: 64,
  /** Not in Round 12: a menu item's count, as a notification badge. Small is for an icon's corner. */
  countBadge: 20,
  countBadgeSmall: 16,
  /** Not in Round 12: an icon button in the left menu's top and bottom rows, from House Cue. */
  menuIcon: 32,
  /** Not in Round 12: the column at the right of an account's menu, for a count or a fill circle. */
  menuMark: 24,
  /** Not in Round 12: a step's circle on a timeline (an order's phases), from House Cue. */
  timelineMarker: 24,
  /** Not in Round 12: the picture on the left menu's profile card. */
  menuAvatar: 32,
  /** A sample profile's picture in the profile menu's "Sign in as" list. Not in Round 12. */
  menuProfileAvatar: 24,
  /** Not in Round 12: a person's photo or a logo on a settings form. */
  photo: 88,
  logoPreviewWidth: 280,
  /** Not in Round 12: a window with tabs keeps this height, so the tabs stay put. */
  tabbedDialog: 760,
  /** Not in Round 12: a brand color to pick. */
  swatch: 56,
  colorTile: 130,
  colorField: 240,
  /** Not in Round 12: a proposal cover or background to pick. */
  coverTile: 200,
  /** Not in Round 12: a box for "how many" in a row. */
  quantity: 112,
  /** Not in Round 12: the columns after the name in a table of equipment to pick, so its groups line up. */
  catalogDetail: 88,
  catalogCost: 92,
  /** Not in Round 12: an array's fields on one line: its numbers with a label over each, then those in its table. */
  arrayNumberLabeled: 90,
  /** The little panel that says which way an array's panels are turned. */
  orientationShort: 14,
  orientationLong: 20,
  arrayNumber: 48,
  arrayAssembly: 120,
  arrayInstallType: 104,
  /** Not in Round 12: the narrowest a field gets in a proposal's price table. */
  priceField: 140,
  /** Not in Round 12: one solar panel in a proposal's drawing of its design. */
  solarPanel: 12,
  /** Not in Round 12: the same, with the drawing in a window of its own. */
  solarPanelLarge: 40,
} as const

export const layout = {
  /** Not in Round 12: a table narrower than this has 12px text. */
  tableRoomy: 840,
  topBarHeight: 60,
  sideNavWidth: 216,
  sideNavCollapsedWidth: 64,
  /** Not in Round 12: an account's own menu, beside its page. Wide enough for "Install Agreement" on one line. */
  accountMenuWidth: 224,
  /** Not in Round 12: a proposal's right side panel, with Design Studio and the build. */
  buildPanelWidth: 290,
  /** Not in Round 12: the Install Agreement and Utility Packet info notes, wide enough to read easily. */
  signeeNoteWidth: 400,
  /** Not in Round 12: the bar that shows with unsaved changes, as tall as the side menus' bottom bar. */
  changesBarHeight: 54,
  /** Not in Round 12: cards that sit side by side stack when they would be narrower than this. */
  pairedCardMinWidth: 400,
  /** Not in Round 12: how wide a proposal has to be for its cards to go two, then three, to a row. */
  proposalTwoColumns: 560,
  proposalThreeColumns: 840,
  /** Not in Round 12: how wide a proposal's card has to be for an array's fields and totals on one line. */
  arrayOneLine: 860,
  /** Not in Round 12: the narrowest card for a battery, adder or main service item, and the menu of their groups. */
  itemCardMinWidth: 260,
  catalogMenuWidth: 220,
  /** The least room for the items to scroll in, before the whole window does. */
  catalogListMinHeight: 200,
  /** Not in Round 12: the narrowest a proposal's equipment lists get before they go under each other. */
  equipmentListMinWidth: 180,
  /** Not in Round 12: from this width the proposal workspace puts its summary beside the map and parts. */
  proposalWorkspaceColumns: 820,
  /** Not in Round 12: the narrowest a part tile gets on the proposal workspace, so two fit beside the map. */
  proposalTileMinWidth: 200,
  /** From this window width the plans fit side by side. Below it each is a card. */
  planColumns: 1000,
  /** Not in Round 12: the rows' labels beside the plans' columns. "Promotional Discount" fits on one line. */
  planLabels: 120,
  planLabelsWide: 200,
  /** Not in Round 12: from this width on, the plans' names have their letter's tile beside them. */
  planTiles: 600,
  /** Not in Round 12: the widest a plan's Company and Plan lists get, on a phone's wide card. */
  planPickerWidth: 320,
  /** Not in Round 12: the page of a proposal or document as it prints, on screen, and its production chart. */
  paperWidth: 900,
  productionChartHeight: 180,
  /** Not in Round 12: a phase on an order's page. Four fit side by side on a wide screen. */
  phaseMinWidth: 260,
  /** Not in Round 12: how wide the office's checklist has to be for its three columns. */
  reviewColumns: 900,
  /** Not in Round 12: the Manage Columns and Support panels. */
  sidePanelWidth: 360,
  /** Not in Round 12: how tall a file shows in its window, and the Details beside it when asked for. */
  filePreviewHeight: 560,
  fileDetailsWidth: 280,
  /** Not in Round 12: the panel that slides in with one of a dealer's requests. */
  requestPanelWidth: 600,
  /** Not in Round 12: the Filter and Sort boxes over a list, from House Cue. */
  tablePopoverWidth: 340,
  /** Not in Round 12: the least height of a list page that keeps its heading and tools in place. */
  listPageMinHeight: 440,
  /** Not in Round 12: the least width of a record card when a list shows as cards. */
  recordCardMinWidth: 260,
  /** Not in Round 12: the chat window. The width, both heights and the gaps to the screen's edges are the live portal's. */
  chatWidth: 455,
  chatHeight: 500,
  /** Not in Round 12: the least a site's chat takes on the account page, so it fits under the top card. */
  siteChatMinHeight: 380,
  /** Not in Round 12: the search box of a chat that is part of a page. */
  chatSearchMaxWidth: 320,
  /** Not in Round 12: the list of people on the office's Chat page. */
  chatPeopleWidth: 340,
  /** Not in Round 12: who gets a message to several people, beside it. */
  campaignContactsWidth: 260,
  chatRight: 20,
  chatBottom: 10,
  /** Not in Round 12: a picture, video or recording in a chat message. */
  chatPictureWidth: 260,
  chatPictureHeight: 160,
  /** Not in Round 12: a screenshot or recording on the Report an Issue form. */
  capturePreviewMaxHeight: 220,
  /** Not in Round 12: the dropdown that switches an account's sites. */
  sitePickerMaxWidth: 520,
  /** Not in Round 12: the account menu's site switch list, wide enough for a full address. */
  siteSwitchMenuWidth: 320,
  /** Not in Round 12: its list, about four sites, before it scrolls. */
  siteListMaxHeight: 264,
  /** Not in Round 12: the search box above the office's dashboard cards. */
  dashboardSearchMaxWidth: 480,
  /** Not in Round 12: the left menu's search box and its list of results, from House Cue. */
  menuSearchWidth: 360,
  menuSearchListHeight: 320,
  /** Not in Round 12: a list of people to pick one from, in a window. */
  pickListHeight: 240,
} as const

/** Animation times in ms. `menu` is Round 12's left-menu slide (0.18s); `filter` matches it. */
export const motion = {
  menu: 180,
  filter: 180,
  /** Not in Round 12: how long Delete Site is held down before it deletes. */
  hold: 3000,
} as const
