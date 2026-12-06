# Architecture

Hourbridge is one TypeScript codebase that ships as a web app (PWA), Electron desktop apps for macOS and Windows, and an iOS app (Capacitor). All three share the same time engine and most of the UI.

## Repository layout

```
src/core/       Platform-free TypeScript: time engine, planner, DST, public holidays, people and
                days off, share links and ICS, city search, persistence, the state hook.
                Pure and unit-tested. Shared by every app.
src/ui/         Shared React components and design tokens (CityPicker, SettingsPanel, PlannerBar,
                PersonEditor, DaysOffEditor, Boards, tokens.css)
src/renderer/   Electron UI (main window and widget); also the desktop grid of the web app
src/mobile/     Touch UI (iOS, and the web app on phones) and the Capacitor adapter (native.ts)
src/web/        Web shell: picks the desktop or touch UI, install prompt, service worker, manifest
src/main/       Electron main process (windows, menu, menu-bar clock, IPC validation)
src/preload/    Electron preload: the only bridge between renderer and main
ios/            Capacitor-generated Xcode project (Swift Package Manager)
scripts/        Icon generator, the service-worker build step, the public-holiday data generator,
                and the web preflight check
docs/           These pages
vercel.json     Hosting config for the web app (headers, CSP, build)
.claude/skills/ Engineering playbooks for this repo (architecture rules, time correctness, UI review)
```

## Rules that keep it working

- **All time math lives in `src/core`.** Components never compute offsets or format times themselves. `src/core` never imports from `renderer`, `mobile` or `web`.
- **Start from an absolute instant.** Conversions go through Luxon's `setZone` from a real moment in time, never by adding hours to wall-clock numbers. That is what makes half-hour zones (India, +5:30), 45-minute zones (Nepal, +5:45) and daylight-saving changes come out right.
- **A home day always has 24 columns.** On a daylight-saving change, a skipped hour is shown as an empty slot and a repeated hour is labelled; the grid, the planner and the selection rely on there being exactly 24.
- **Platform features sit behind small adapters**: `window.hb?.` on desktop and `src/mobile/native.ts` on iOS. In a plain browser and in tests they do nothing, so the same code runs everywhere.
- **Stored state is versioned and validated** (`src/core/persistence.ts`). Any change to its shape needs a version bump and a migration, and old data must keep loading.
- **Untrusted input goes through a parser.** Imported settings files and `#share=` links are checked by `parseSettingsFile` and `parseShareHash` before anything reaches state, storage or the DOM.
- **No third-party requests.** The web app's Content-Security-Policy is `'self'` only, in both `vercel.json` and `src/web/index.html`, and a test keeps the two in step.

The detailed rules, including the product rules that are easy to break (working hours, public holidays, people and days off), are in [`CLAUDE.md`](../CLAUDE.md) and the playbooks under [`.claude/skills/`](../.claude/skills/): [`lead-engineer`](../.claude/skills/lead-engineer/SKILL.md) for structure and the definition of done, [`time-correctness`](../.claude/skills/time-correctness/SKILL.md) for anything involving time, [`ui-review`](../.claude/skills/ui-review/SKILL.md) and [`web-preflight`](../.claude/skills/web-preflight/SKILL.md) for UI and the built site.

## Privacy

Hourbridge has no backend, no accounts and no analytics. Cities, settings, people and days off live in the browser's local storage (on iOS, mirrored into native Preferences). Share links carry their data in the URL fragment, which browsers never send to a server. The calendar buttons are plain links that you choose to open. Anything that would change this is planned in the [roadmap](roadmap.md), behind decisions that come first.

## Security model (desktop)

- The renderer runs with `sandbox`, `contextIsolation`, no Node integration and a strict CSP; the preload exposes a small set of typed methods and nothing else.
- Every privileged IPC call validates its sender (the packaged `file://…/renderer/index.html` or the dev-server origin) and its payload in the main process.
- Navigation and `window.open` are denied; only `https:` links open externally. All permission requests are denied except clipboard writes.
- Single-instance lock; window bounds are validated against attached displays before restoring.

## Stack

- [electron-vite](https://electron-vite.org/) · Electron 45 · React 19 · TypeScript
- [Vite](https://vite.dev/) static build and a small hand-written service worker for the web app
- [Capacitor](https://capacitorjs.com/) 8 (iOS, Swift Package Manager)
- [Luxon](https://moment.github.io/luxon/) for all time-zone math
- Public-holiday data generated from [date-holidays](https://github.com/commenthol/date-holidays); see [Public-holiday data](holiday-data.md)
- Vitest and Testing Library
