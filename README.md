# Hourbridge

[![CI](https://github.com/iprime2/hourbridge/actions/workflows/ci.yml/badge.svg)](https://github.com/iprime2/hourbridge/actions/workflows/ci.yml)
[![Security](https://github.com/iprime2/hourbridge/actions/workflows/security.yml/badge.svg)](https://github.com/iprime2/hourbridge/actions/workflows/security.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

**Hourbridge is a free, open-source timezone planner.** Line up any number of cities and people, see at a glance who is awake, at work, on a public holiday or on a day off, pick a meeting time, and share it.

It runs in **any modern browser** (installable, works offline) and as apps for **macOS**, **Windows** and **iOS**, all from one TypeScript codebase. There is no account, no backend and no tracking: everything stays on your device.

Hourbridge is released under the [MIT License](LICENSE), and **anyone is welcome to contribute**. See [Contributing](#contributing).

## Features

**Plan across time zones**

- Any number of cities in one 24-hour grid. Hover, click or drag across hours to select a meeting.
- **Your working hours and days** are set once, in your home time zone, and shown in every city's local time, so the green columns line up. A moon marks a city that is asleep then.
- **Meeting planner**: each person's local time for the selection, who would be asleep, the best times (you're working and nobody's asleep) or the best compromise. Meetings from 15 minutes, starting on any quarter hour.
- **Good times in the days ahead**: the best slots of the next 7 or 14 days, one click to open.
- **Weekly meetings**: *Repeats weekly?* checks the same slot for the next 4, 8 or 12 weeks and flags the weeks a city's local time moves because its clocks change, and the weeks someone is on a holiday or a day off.
- Half-hour and 45-minute zones (India, Nepal) and daylight-saving changes are handled correctly, with `DST` and `DST soon` badges.

**People, holidays and days off**

- **People**: name the person on a row ("Tom" in London) and give them their own working hours and days in their city's time; the planner only counts them as free inside those hours.
- **Boards**: keep separate lists of cities, for a team, a client or family.
- **Public holidays** for 205 countries, offline, judged on each city's own date. A holiday elsewhere takes that city out of the best times; one at home is a day off by default.
- **Your own days off**: add festivals the holiday data lacks, company holidays or someone's leave, on any row.

**Share it**

- **Copy details**, **Add to calendar** (`.ics`), or open **Google Calendar** and **Outlook** with the meeting filled in.
- **Share links** carry your cities and the planned meeting; whoever opens one sees it in their own time zone. The data rides in the URL fragment, which is never sent to a server.
- **Export and import** your cities and settings as a file, with a preview before anything is replaced.

**Everywhere**

- **A guided tour** on your first visit shows every part of the app and how to use it; take it again any time from Settings.
- **Starts where you are**: on your first visit your own time zone is home, read from your device (nothing is sent anywhere).
- Search every IANA time zone by city, country, abbreviation (`PST`) or UTC offset (`+5:30`); rename cities, set any one as home, and reorder by dragging or with the keyboard.
- Light, dark and system themes with WCAG AA contrast; 12- or 24-hour clock; keyboard shortcuts on desktop.
- The web app picks a desktop grid or a touch layout to suit the screen, installs like an app, and works fully offline after the first visit.
- Desktop extras: an always-on-top widget and, on macOS, a menu-bar clock.

## Quick start

You need [Node.js](https://nodejs.org/) 22 and npm.

```bash
git clone https://github.com/iprime2/hourbridge.git
cd hourbridge
npm ci
npm run dev:web   # open http://localhost:5175
```

| Command | What it does |
| --- | --- |
| `npm run dev:web` | The web app at http://localhost:5175 (desktop grid at 900 px and wider with a mouse, touch layout otherwise) |
| `npm run dev` | The desktop app (Electron) with hot reload |
| `npm run dev:mobile` | The touch UI at http://localhost:5174 |
| `npm test` | Unit and UI tests (Vitest) |
| `npm run lint` | TypeScript typecheck |
| `npm run build:web` | Build the website into `dist-web/` |

To host your own copy, build with `npm run build:web` and serve `dist-web/` from any static host; [Web app and hosting](docs/web-app.md) has the details, including a free Vercel setup.

| Platform | Built with | How to get it |
| --- | --- | --- |
| Web (any browser, phone or desktop) | Static site and service worker | Deploy `dist-web/`; see [Web app](docs/web-app.md) |
| macOS (Apple Silicon and Intel) | Electron | Build it yourself; see [Desktop apps](docs/desktop.md) |
| Windows | Electron | Build it yourself; see [Desktop apps](docs/desktop.md) |
| iOS and iPadOS 15+ | Capacitor | Build it in Xcode; see [iOS app](docs/ios.md) |

Desktop and iOS builds are unsigned and not published to any store; the web app is the easiest way to use Hourbridge.

## Documentation

| Page | What it covers |
| --- | --- |
| [Architecture](docs/architecture.md) | How the code is laid out, the rules that keep it working, privacy and security model |
| [Web app and hosting](docs/web-app.md) | The PWA, the preflight check, deploying your own copy |
| [Desktop apps](docs/desktop.md) | Electron, the widget, packaging, macOS signing, Microsoft Store |
| [iOS app](docs/ios.md) | Building and shipping the Capacitor app |
| [Public-holiday data](docs/holiday-data.md) | How holidays are generated, known gaps, licence |
| [CI and releases](docs/ci-and-releases.md) | Checks on every pull request, release process |
| [Roadmap](docs/roadmap.md) | What comes next, and good first projects |

## Contributing

Contributions are welcome from anyone: bug reports, ideas, documentation, tests and code.

1. Read [CONTRIBUTING.md](CONTRIBUTING.md) for setup, the rules that are easy to break, and how to test time logic.
2. Look for issues labelled `good first issue` or `help wanted`, or pick a next step from the [roadmap](docs/roadmap.md). For anything large, open an issue first.
3. Fork, branch from `main`, and open a pull request. CI builds and tests it on Linux, macOS, Windows and iOS.

Please follow the [Code of Conduct](CODE_OF_CONDUCT.md), and report security problems privately as described in [SECURITY.md](SECURITY.md).

## Acknowledgements

- Time-zone math by [Luxon](https://moment.github.io/luxon/), on the IANA time zone database (public domain).
- Public-holiday data generated from [date-holidays](https://github.com/commenthol/date-holidays) (code ISC; holiday data [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) © the date-holidays contributors). Keep this credit if you redistribute the data.
- Built with [React](https://react.dev/), [Vite](https://vite.dev/), [electron-vite](https://electron-vite.org/), [Electron](https://www.electronjs.org/) and [Capacitor](https://capacitorjs.com/).

## License

[MIT](LICENSE) © 2026 Sushil Gupta.
