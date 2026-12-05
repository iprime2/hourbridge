# Web app and hosting

The web app is the main way to use Hourbridge: nothing to download, nothing to sign, and free to host. It is the same planner as the desktop and iOS apps, built as a static site with a service worker.

## How it behaves

- **One build, two layouts.** `npm run build:web` produces `dist-web/`, a single page. On a wide screen with a mouse or trackpad (`min-width: 900px` and `pointer: fine`) it shows the desktop grid; on phones and touch-first tablets it shows the touch layout. Resizing the window switches live and keeps your cities and settings.
- **Offline-first.** A service worker caches the whole site on the first visit. The per-country public-holiday files are kept the first time a country is used, so a country you have never opened has no holidays offline. Each deploy gets its own cache, named by a hash of every file; the new version installs in the background and takes over the next time the app is opened (an open tab is never swapped mid-use), and the old cache is deleted.
- **Installable.** Chromium browsers offer an *Install* button (the app shows its own prompt, remembered for 30 days if dismissed). iOS Safari has no install API, so the app explains *Share → Add to Home Screen*.
- **Nothing leaves the device.** There is no backend, no analytics and no third-party requests. Opening a share link or a calendar button is something you do; the app itself makes no request.
- **Browser differences.** There is no desktop widget or menu-bar clock (they need Electron). *Share* uses the browser's share sheet when it has one, with the `.ics` attached where supported, and otherwise copies the details.

## Build and check it locally

```bash
npm run build:web      # → dist-web/ (also stamps the service worker's cache list)
npm run preview:web    # serve dist-web/ at http://localhost:4175 to try install and offline
npm run preflight:web  # check dist-web/ in real Chromium with vercel.json's headers
```

`preflight:web` serves the built site with the exact headers from `vercel.json`, then checks it at desktop and phone sizes: no CSP violations or console errors, the service worker activates, the manifest is installable, the right layout is chosen, the app reloads offline, and, with the clock fixed on a public holiday, a country's holiday file loads under the CSP, is kept by the service worker and still shows offline. It exits non-zero if anything fails.

Options: `--shots <dir>` saves light and dark screenshots, `--clean` rehearses Vercel's install and build from the last commit, `--serve-only` only serves. Playwright is not a project dependency; install it outside the repo:

```bash
npm i --no-save --prefix "${TMPDIR:-/tmp}/hb-playwright" playwright-core
```

More detail is in [`.claude/skills/web-preflight/SKILL.md`](../.claude/skills/web-preflight/SKILL.md).

## Deploy your own copy

### Vercel (free tier)

`vercel.json` already contains everything Vercel needs.

1. Sign in at [vercel.com](https://vercel.com) with GitHub, then **Add New… → Project**, and import your fork of the repository.
2. Keep **Root Directory** as `./`. If Vercel's form shows Vite's placeholder defaults instead of the values in `vercel.json`, enter them by hand: **Application Preset** *Other*, **Install Command** `ELECTRON_SKIP_BINARY_DOWNLOAD=1 npm ci`, **Build Command** `npm run build:web`, **Output Directory** `dist-web`. No environment variables are needed.
3. **Deploy.** Every push to the production branch then redeploys, and every pull request gets its own preview URL.

Vercel's Hobby plan is free but restricted to personal, non-commercial use. If your copy earns money or is run for a business, use another host or a paid plan.

### Any static host

Netlify, Cloudflare Pages, GitHub Pages, S3 and others all work: run `npm run build:web` and serve `dist-web/`. The build uses relative URLs, so it also works under a sub-path such as `https://user.github.io/hourbridge/`. Copy the headers from `vercel.json` if the host lets you set them: the strict Content-Security-Policy (no third-party scripts, styles, fonts or connections), `nosniff`, no framing, no referrer, and `Cache-Control: no-cache` on `sw.js` so updates are noticed.

`ELECTRON_SKIP_BINARY_DOWNLOAD=1` in the install command stops a website build from downloading Electron's ~100 MB binary, which it never runs.

## Name

The app is called Hourbridge. No domain is registered and nothing is published under the name yet. If you publish your own copy under a public name, check the domain, store names and trademarks first. The displayed name is in `src/web/public/manifest.webmanifest`, `src/web/index.html` and the app header.
