# Contributing to Hourbridge

Thanks for helping. Hourbridge is open source under the [MIT License](LICENSE), and contributions of every size are welcome: bug reports, ideas, documentation, tests and code.

By taking part you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md). Please report security problems privately, as described in [SECURITY.md](SECURITY.md), not in a public issue.

## Ways to help

- **Report a bug.** Open an issue with the bug template. Time-zone bugs are much easier to fix with the cities, the date and what you expected to see.
- **Suggest a feature.** Open an issue with the feature template first, so we can agree on the shape before you write code.
- **Pick something up.** Issues labelled `good first issue` or `help wanted` are ready to work on. The [roadmap](docs/roadmap.md) lists bigger next steps that need no backend.
- **Improve holiday data.** Missing countries and India's festival holidays come from the upstream [date-holidays](https://github.com/commenthol/date-holidays) project; fixing them there helps everyone (see [Public-holiday data](docs/holiday-data.md)).

For anything large, or anything that would add a backend, a third-party service or a new dependency, open an issue before you start.

## Set up

You need Node.js 22 and npm. Building or running the iOS app needs a Mac with Xcode; everything else works on Linux, Windows (including WSL) and macOS.

```bash
git clone https://github.com/iprime2/hourbridge.git
cd hourbridge
npm ci
npm run dev:web   # the web app at http://localhost:5175
```

Other ways to run it:

```bash
npm run dev          # the desktop app (Electron) with hot reload
npm run dev:mobile   # the touch UI at http://localhost:5174 (use device emulation)
npm test             # Vitest
npm run test:watch   # Vitest in watch mode
npm run lint         # TypeScript typecheck
```

The web app shows the desktop grid when the window is at least 900 px wide with a mouse, and the touch layout otherwise.

## Make a change

1. Fork the repository and create a branch from `main`.
2. Make your change, with tests (see below).
3. Run the same checks CI runs:

   ```bash
   npm test && npm run lint && npm run build && npm run build:mobile && npm run build:web
   ```

   If you changed the web shell, the service worker, `vercel.json`, shared UI or `src/core`, also run `npm run preflight:web` (it needs Playwright; see [Web app](docs/web-app.md)).
4. Open a pull request against `main` and fill in the template. CI runs tests and builds on Linux, macOS, Windows and iOS; the macOS, Windows and iOS jobs only run there, so keep an eye on them.

Keep pull requests small and about one thing. A reviewer may ask for changes; that is normal, not a rejection.

### Commit messages

Use short conventional subjects, for example:

```
feat: list days off in the upcoming holidays panel
fix: keep the selection when the home city changes
docs: explain the share link format
refactor: move slot search into src/core
test: cover the Sydney fall-back day
chore: update vite
```

## Rules that are easy to break

The full list is in [`CLAUDE.md`](CLAUDE.md) and [docs/architecture.md](docs/architecture.md). The ones that come up most:

- **All time math lives in `src/core`**, which never imports UI code. Components never compute offsets or format times themselves.
- **Start from an absolute instant.** Convert with Luxon's `setZone`; never add hours to wall-clock numbers.
- **Working hours are in the home time zone, both ends inclusive.** 1 PM to 9 PM covers the 1 PM … 9 PM tiles. A person's own hours are in *their* city's time.
- **Holidays and days off belong to a city's own calendar date** at that moment, not the home date.
- **The home day always has 24 columns.** Handle `transition === 'skipped'` (an hour that does not exist) before showing or selecting a column.
- **Stored state is versioned.** Changing its shape needs a version bump and a migration in `src/core/persistence.ts`, and older data must still load.
- **Settings files and share links are untrusted input.** They go through `parseSettingsFile` / `parseShareHash` before anything reaches state, storage or the DOM. Share links stay in the URL fragment and carry cities (and at most one meeting), never personal data.
- **No third-party scripts, fonts or requests**, and no loosening of the Content-Security-Policy, without discussing it first.
- **Platform features sit behind adapters** (`window.hb?.`, `src/mobile/native.ts`) that do nothing in a browser and in tests.
- **Never edit `src/core/holidayData/` by hand**; regenerate it with `npm run generate:holidays`.

## Tests

Every behaviour change comes with a test. Tests use Vitest; UI tests use Testing Library in jsdom.

Anything that touches time needs the awkward cases, as described in [`.claude/skills/time-correctness/SKILL.md`](.claude/skills/time-correctness/SKILL.md):

- a half-hour zone (Asia/Kolkata) or a 45-minute zone (Asia/Kathmandu),
- a daylight-saving zone in each hemisphere (America/New_York, Australia/Sydney), including a change day,
- a zone without daylight saving (Asia/Tokyo),
- a moment where the date differs between cities (crossing midnight).

Pin instants with `DateTime.fromISO('2025-03-09T07:30:00Z')`; never assert against the current time or depend on the machine's time zone. Use fake timers for anything that ticks.

Some gotchas: jsdom has no `DragEvent` or `Blob.stream`; the shared test setup turns public holidays off, so a test that needs them installs a loader; and it clears saved state between tests.

## UI changes

- Check both layouts (desktop grid and touch), in light and dark themes. `npm run preflight:web -- --shots out/shots` saves screenshots.
- Everything must be reachable by keyboard on desktop, with a visible focus ring. Touch targets are at least 44 pt.
- Never carry meaning by colour alone: working hours, holidays and people's own hours all have a shape or a label too.
- Colours come from the tokens in `src/ui/tokens.css`. Page-level touch rules are scoped to `html.is-mobile-ui`.
- The first-visit tour (`src/ui/Tour.tsx`, words in `src/ui/tourSteps.ts`) highlights elements by their `data-tour` attribute. Moving or renaming one of those controls? Keep its marker and update the step's text if what it does changed: a test fails when a step points at nothing.
- The `ui-review` playbook in [`.claude/skills/ui-review/SKILL.md`](.claude/skills/ui-review/SKILL.md) is the checklist reviewers use.

## Platforms you can't build locally

The iOS app and the macOS and Windows packages can't be built on Linux. CI builds them on every pull request. Please say in your pull request what you checked yourself and what you are relying on CI for.

## Licence

By contributing, you agree that your contribution is licensed under the [MIT License](LICENSE), the same as the rest of the project. The bundled public-holiday data keeps its own licence (CC BY 3.0); see [Public-holiday data](docs/holiday-data.md).
