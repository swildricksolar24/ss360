# ss360: Solar Suite 360 portal redesign

A clickable prototype of the redesigned Solar Suite 360 dealer portal (live site: portal.solartopps.com), styled from **Round 12** of the Solar Suite 360 design canvas (see Design sources). Pages run on made-up sample data through a fake API, and are built so the real portal API can be connected later without rewriting them.

## Stack

React 19 + TypeScript + Vite, MUI themed from ST tokens, React Router, TanStack Query, MSW (fake API), Vitest + Testing Library, Playwright, Storybook. Node 24, npm.

## Commands

- `npm run dev`: app at http://localhost:5173 (fake API on)
- `npm run check:quick`: format check, lint, typecheck, and the unit tests that depend on files changed since `origin/main`. Run before every push. GitHub runs every suite after it.
- `npm run check`: format check, lint, typecheck, all unit tests, build. For large or risky changes.
- `npm test` / `npm run test:stories` / `npm run e2e`: unit tests / every story in Chromium / Playwright click-through
- `npm run storybook`: component review at http://localhost:6006
- `npm run format`: Prettier

## Layout

- `src/app/`: `App.tsx`, `providers.tsx` (theme + query client, shared with tests and Storybook), `routes.tsx` (every route), `navigation.ts` (sidebar sections)
- `src/theme/`: `tokens.ts` (ST values) and `theme.ts` (MUI theme built from them)
- `src/layout/`: AppShell, TopBar, SideNav
- `src/components/`: shared UI used by more than one section
- `src/features/<section>/`: one folder per portal section (auth, dashboard, chat, requests, orders, accounts, sites, proposals, sales, reports, resources, users). Pages and section-only components live here.
- `src/api/`: `client.ts` (fetch wrapper), `types.ts` (record shapes), one query-hook file per section
- `src/mocks/`: MSW `browser.ts`, `handlers/` per section, `data/` sample records
- `e2e/`: Playwright specs
- `docs/portal-map.md`: inventory of every live-portal page. `docs/design-decisions.md`: log of design choices.

## Rules

- **Design tokens only.** Colors, type, radii, shadows and layout sizes come from `src/theme`. No hex values, font sizes or shadows typed into components. If Round 12 lacks a value, add it to `tokens.ts` with a comment and note it in `docs/design-decisions.md`.
- **The font is Geist** (via `@fontsource/geist`), for everything, the logo's lettering too. Use the theme's sizes (`fontSize` in `tokens.ts`: 11 badges, 12, 14, 16, 18, 28) and weights (400, 500, 600), never one in between. Digits are equal-width everywhere, set once in the theme.
- **Every page gets** a route in `routes.tsx`, a Storybook story, and coverage in the Playwright smoke test or a unit test.
- **Data goes through hooks.** Pages call hooks in `src/api/` (TanStack Query → `apiGet`), never `fetch` directly. Each new endpoint gets a matching MSW handler and sample data.
- **Made-up data only.** The live portal holds real customer names, addresses, phones and emails. Sample data copies the shapes and formats, never the values. Never commit real customer or staff data, screenshots containing it, or credentials.
- **The live portal is read-only for Claude.** When mapping it, only read pages: no form submits, saves, deletes or settings changes. The user signs in; Claude never types passwords.
- **Accessible by default.** Use semantic MUI components, real labels, one `h1` per page, and visible focus. The Storybook a11y addon flags problems.
- **Branches and PRs.** Work on a branch, run `npm run check:quick` (plus the stories and Playwright tests of what changed), open a PR against `main`.

## Design sources

- **Round 12 design canvas** (the app's look: colors, corners, menu, logo, dark mode; its fonts were replaced by Geist): https://claude.ai/artifact/1jjdPhJriJt33HQBdsWUwj, page "Round 12: merged logo, dark green in dark mode", logo option A (green tile). It wins over ST where the two differ. Copy only its styling, never its sample names or emails.

- **ST - Design System** (the only Figma library to use, for Figma work): https://www.figma.com/design/HWZKpV7Im3Fm5upnjeZKcP/ST---Design-System
- **Redesign work file "fire"**: https://www.figma.com/design/S1uc0ofZgWwogvblABQfTI/fire
  - Proposal Design Request modal (redesign): node 8:268
  - Design Requests list page (redesign): node 12:183
  - Local components for those pages: nodes 8:264 and 12:150
- Do not use the SolarSuite360 or ND-SolarToppsSharedLib libraries.
