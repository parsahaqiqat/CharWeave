---
title: Hand-off
section: Hand-off
---
The kit lives in `brand/` in the repository. Rebuild it with `bash brand/build/make.sh`, which needs Python with shapely, fontTools, uharfbuzz and segno, plus Node with Playwright and ffmpeg.

## What the pull request changes

- **`packages/ui/tokens/chartaab.css`** is now CharWeave's version 2 token file. It still defines every variable of Chartaab's version 1, plus the new ones (accent hover, selected, weft, threads, mono font). The light canvas is still #FFFFFF and the dark one #121316.
- **`packages/ui/tokens/manifest.json`** has the new SHA-256, so `pnpm design:validate` passes.
- **IBM Plex Sans and IBM Plex Mono** are added to `packages/ui/tokens` with their licences.
- **`apps/web/src/styles.css`:**
  - the Plex `@font-face` rules;
  - `--cw-font-mono` reads `--font-mono`;
  - the primary button's hover uses `--color-accent-hover` instead of the orange;
  - the brand mark no longer sits on an orange tile.
- **`apps/web/src/brand.tsx`** is new: the drawn wordmark, which takes the colour of its text. `apps/web/src/ui.tsx`'s `Brand` uses it, with the woven card.
- **`apps/web/public/`** gets the favicon, the touch and web app icons, the manifest and the icon sprite. **`apps/web/index.html`** links them, with a theme colour for light and dark.
- **`brand/`** holds the whole kit. `.prettierignore` skips it.

## Implemented in the app

The live app now uses the icon sprite and woven sign-in artwork. The board scrolls horizontally and offers a keyboard and touch Move to control on cards. Authenticator sign-in has its own step.

The second pass applies the kit to the issue list and drawer, the board on phones, project access, teams, administration, audit entries, MCP connections, and the first-run and recovery dialogs. It adds role explanations, status icons, due date warnings, and confirmation or copy controls where the underlying feature already exists.

## Left for the app

These are code changes, numbered as in `brand/ui-inventory.md`:

- **Toasts with Undo** (7): moving cards, adding members and saves.
- **Issue search that waits and keeps its results** (1, 2).
- **Authenticator QR enrollment** (17).
- **Field errors** (20).
- **One name per role and per thing** (22 to 24).
- **Audit log filters, pagination, and CSV export** (21, 28, 33).
- **Empty states** (37, 38).
- **44 px targets on touch** (40).

Lift the components from `brand/ui/charweave.css`. Each screen in `brand/screens/` shows the result.
