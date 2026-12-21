# Design decisions

A running log of design choices that differ from the live portal or fill gaps in the ST - Design System. Newest first.

| Date       | Decision                                                                                                                                                                                                                                                                                                                                                                                | Why                                                                                                                                                          |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-12-21 | **One form standard for every form** (rules in [Form standard](#form-standard) below). Built in code in `src/components/form` and in Figma on the fire file's [Form Standard page](https://www.figma.com/design/S1uc0ofZgWwogvblABQfTI/fire?node-id=21-373).                                                                                                                            | Requested by Neal Uppal (Dec 19): consistent branding, clear grouping, fewer wasted rows, clear required/optional marks, layouts for desktop, tablet, phone. |
| 2026-12-21 | Single choices with 2-4 options use **Radio Cards** (local component built from ST tokens) instead of the ST segmented button used in the first Proposal Design Request mock.                                                                                                                                                                                                           | ST has no radio. Cards hold a short description, stack on phones, and keep color to the selected card. Replaces the segmented-button entry below for forms.  |
| 2026-12-21 | **Cancel is a text button** (no fill, Gray/800 label). Built locally in Figma ("Text Button / L"); MUI `variant="text"` in code.                                                                                                                                                                                                                                                        | ST has Primary (orange), Secondary (gray) and Tertiary (green) only. A plain Cancel keeps the bar to one color and makes the primary action obvious.         |
| 2026-12-21 | **Published on GitHub Pages** at https://swildricksolar24.github.io/ss360/, rebuilt on every push to main. The build uses base path `/ss360/`; the router and the fake-API worker follow it, and `404.html` is a copy of `index.html` so links straight to a page (e.g. /ss360/dashboard) work.                                                                                         | Requested, so the prototype can be shared by link. It runs only on the fake API and made-up data. Anyone with the link can open it while the repo is public. |
| 2026-12-21 | **Light and dark modes**. The app follows the system setting until you pick one with the sun/moon switch (top bar, and top-right of login); the choice is saved in the browser. Dark mode uses ST Solid/800 for the page and Solid/400 for cards, with white text.                                                                                                                      | Requested. Built from ST Solid colors; the Brand Slate top bar and orange active tile stay the same in both modes.                                           |
| 2026-12-21 | Dark mode uses **two tints not in ST**: green #5fb58a and blue #5aa9d6, in place of Brand Green and System Blue                                                                                                                                                                                                                                                                         | Brand Green and System Blue are too dark to read on dark surfaces. Kept in tokens.ts under darkMode; replace if ST adds dark-mode colors.                    |
| 2026-12-21 | **Prototype helper**: a small floating pill on every page (login included) with a drag grip and a "Sign in as" menu of four made-up sample accounts (Dealer, Account Rep, Designer, Admin) plus "Back to login". Drag it anywhere, or use the arrow keys on the grip; its spot is saved in the browser. It starts bottom-left, just right of the sidebar, so it never covers nav items. | Quick sign-in for demos and reviews. Prototype only; remove when real sign-in is connected.                                                                  |
| 2026-12-21 | **Solar Suite 360 logo** (from the live portal, solar-logo.svg) replaces the Solar Topps logo in the top bar, login and dashboard. A white variant turns the dark "SUITE 360" text white for the navy top bar.                                                                                                                                                                          | The ST - Design System has no SS360 logo. The app opens on login, and signing in leads to the dashboard.                                                     |
| 2026-12-21 | Lint with **oxlint** (what Vite now scaffolds) instead of ESLint                                                                                                                                                                                                                                                                                                                        | Same role and much faster. Rules are in `.oxlintrc.json`.                                                                                                    |
| 2026-12-21 | The repo lives in the OneDrive `ss360` folder                                                                                                                                                                                                                                                                                                                                           | User's choice. If OneDrive causes locked files or slow installs, move it to `C:\dev\ss360`; GitHub is the backup.                                            |
| 2026-12-21 | Sidebar label **"Request" → "Requests"**                                                                                                                                                                                                                                                                                                                                                | Reads naturally with the "Design Requests" page title. Revert if the app label must stay.                                                                    |
| 2026-12-21 | Active sidebar item is a **solid Brand Orange tile with white icon and label**                                                                                                                                                                                                                                                                                                          | Matches the Figma redesign of the Design Requests page.                                                                                                      |
| 2026-12-21 | The ST library has no radio button. **Single-choice options use the ST segmented button**, with its hover state as "selected".                                                                                                                                                                                                                                                          | Keeps to ST components only. Used in the Proposal Design Request form.                                                                                       |
| 2026-12-21 | The ST library has no app sidebar or data table. These are **built locally from ST tokens**, with the table header styled after ST Table Row (Brand Green).                                                                                                                                                                                                                             | Figma local components: Nav Item, Request Row, Request Type Pill (fire file, node 12:150).                                                                   |
| 2026-12-21 | Request type shown as a **colored pill**: orange for New Proposal, green for Existing Proposal                                                                                                                                                                                                                                                                                          | Scannable at a glance; the same pill is used in the request form.                                                                                            |
| 2026-12-21 | Design Requests shows **12 rows per page** in the Figma design                                                                                                                                                                                                                                                                                                                          | Fits on one screen in the mock. The live portal uses 50; decide during build.                                                                                |

## Form standard

The one template every redesigned Solar Suite 360 form uses. It changes how forms look and read, not what they do: the same fields, rules and results as the live portal.

- **Code:** `src/components/form` (`import { FormPage, FormSection, FieldGrid, … } from '../components/form'`). Storybook: **Form** group; "Form/FormPage → Full Template" shows every pattern together.
- **Figma:** fire file, [Form Standard page](https://www.figma.com/design/S1uc0ofZgWwogvblABQfTI/fire?node-id=21-373): desktop (1440), tablet (768) and mobile (375) frames, a rules panel, and the local components (Section Header, Field Message, Radio Card, Attachment Row, Text Button, Form Action Bar). Inputs, dropdowns, checkboxes, file upload and buttons are ST - Design System instances.

### Page and sections

1. **`FormPage`** holds the whole form: overline, one `h1` title, an optional one-line description, then "Fields marked \* are required. Everything else is optional." Content is centered with a max width of 1200px (MUI `lg`).
2. **`FormSection`** is a white card (ST Gray/200 border, 16 radius) with an `h2` title and one line of description. Group fields by the task ("Customer", "System", "Attachments"), not by database table. Order sections in the order people answer them.
3. Sections stack with 24px gaps (16 on phones). Card padding is 32 / 24 / 16 (desktop / tablet / phone).

### Field grid

4. **`FieldGrid`** is 1 column on phones, 2 from 600px (`sm`), 3 from 1200px (`lg`). `columns={2}` caps it.
5. Fields take one cell. Use `span={2}` for medium-long values (street address) and `span="full"` for long text, radio cards and attachments. Short related fields share a row (city, state, ZIP); never leave a field alone on a wide row when a neighbour can join it.
6. Gaps: 24px between columns (16 on phones), 20px between rows.

### Labels, required and optional

7. Every field has a visible label; placeholders are only examples ("e.g. 100"), never the label.
8. **Required:** set `required`. The label gets a System Red asterisk and the input gets `required`/`aria-required`. **Optional:** the label gets a gray "(optional)". Every label shows one or the other, so nobody has to guess. A section that is all optional says "(optional)" in its title instead.
9. Groups (radio cards, checkboxes, attachments) are a `fieldset` with a `legend` styled like a field label.

### Help and error text

10. Help text sits under the field (Tiny, Gray/600) and says what to enter or why. For groups it sits under the legend ("Select all that apply.").
11. An error replaces the help text, turns the field red (System Red border and label) and says how to fix it: "Enter a valid email, like name@company.com", not "Invalid". It is linked to the input with `aria-describedby`.
12. Check fields on submit; after that, clear an error as soon as the field is fixed. Do not show errors before the person has tried.

### Choices

13. 2-4 options, one answer: **`RadioCards`** (title + optional one-line description; side by side, stacking on phones). Long lists: **`SelectField`**. Any number of answers: **`CheckboxGroup`**. Yes/no on its own: a single checkbox.

### Conditional fields

14. **`ConditionalField`** shows fields only for the answers they apply to (`showWhen` takes a value, a list or a test). They appear in an indented group with a 2px gray left rule and a small-caps title ("BATTERY DETAILS"), right after the question that controls them.
15. Hidden fields are removed, not greyed out, so they are not filled in, checked or sent.

### Attachments

16. **`AttachmentDropzone`**: dashed box to drop files on or click to browse, with file types and limits in the help text. Each file is a row with its name, size and a "Remove" button. Files over the size or count limit are left out with a message saying why.

### Action bar

17. **`FormActions`** sticks to the bottom of the screen while the form scrolls. Desktop and tablet: Cancel (text button) on the left; Secondary (ST gray) then Primary (ST orange) on the right. Phones: full-width stack with Primary on top.
18. One primary action per form, labelled with what it does ("Submit request", "Save changes"), not "OK".

### Color, type and focus

19. Neutral by default. Orange only for the primary button; Brand Green only for selected choices and checkboxes; System Red only for required marks and errors; System Blue only for links.
20. Montserrat and ST text styles only (titles Heading 6, section titles Small Bold, labels Tiny Semibold, help Tiny Regular). Colors, radii and type come from `src/theme`.
21. Every control is reachable by keyboard and shows a visible focus ring: MUI's for inputs, a 2px Brand Green outline for radio cards, the dropzone and the action buttons.
