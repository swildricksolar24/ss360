# Solar Suite 360: portal redesign

A clickable prototype of the redesigned Solar Suite 360 dealer portal, built with the Solar Topps ST - Design System. It runs on made-up sample data through a fake API (MSW), so it needs no backend or login.

**Live prototype:** https://swildricksolar24.github.io/ss360/ (made-up data only). It is rebuilt and republished by `.github/workflows/pages.yml` every time `main` changes.

## Run it

Needs Node 24 or newer.

```powershell
npm install
npm run dev
```

Then open http://localhost:5173. Any email and password sign you in.

## Scripts

| Script                 | What it does                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------- |
| `npm run dev`          | Start the app with the fake API                                                       |
| `npm run check:quick`  | Format check, lint, typecheck and the unit tests of what changed (run before pushing) |
| `npm run check`        | Format check, lint, typecheck, all unit tests and build                               |
| `npm test`             | Unit and component tests (Vitest)                                                     |
| `npm run test:stories` | Render every Storybook story in headless Chromium                                     |
| `npm run e2e`          | Playwright click-through tests (starts the app itself)                                |
| `npm run storybook`    | Component workshop at http://localhost:6006                                           |
| `npm run build`        | Production build into `dist/`                                                         |

The first time you run `npm run e2e` or `npm run test:stories`, install the test browser:

```powershell
npx playwright install chromium
```

## Connecting a real API later

Pages fetch through hooks in `src/api/`. To point them at a real backend, create `.env.local` from `.env.example`. Set `VITE_API_BASE_URL` to the API's address and `VITE_USE_MOCKS=false`.

## Where things are

See [CLAUDE.md](CLAUDE.md) for the folder layout, rules and Figma links, and [docs/](docs/) for the portal map and the design decision log.
