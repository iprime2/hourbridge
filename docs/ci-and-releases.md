# CI and releases

## Checks on every pull request

**CI** (`.github/workflows/ci.yml`) runs on pull requests to `main` and on pushes to `main`:

| Job | Runs on | What it does |
| --- | --- | --- |
| `build` | Linux | `npm ci`, tests, typecheck, desktop build, iOS web-layer build, web build |
| `mac_package` | macOS | Unsigned `.app` packaging dry run, to catch electron-builder and entitlements mistakes |
| `win_package` | Windows | Builds the Store `.appx` with a placeholder identity and checks it contains the resource index and every tile |
| `ios_build` | macOS | `cap sync` and `xcodebuild` for the iOS Simulator, without signing |

**Security** (`.github/workflows/security.yml`) runs on the same events:

- Build and test.
- Google **OSV Scanner** on `package-lock.json`. It fails on known-vulnerable dependencies; documented, time-limited exceptions live in `osv-scanner.toml`, each with its reason and an expiry date. Prefer upgrading a dependency over adding an exception.
- **Trivy** filesystem scan. It fails on CRITICAL findings and uploads HIGH and CRITICAL ones to GitHub code scanning.

A pull request from a fork runs the same checks. None of them needs a secret.

The web app also gets a Vercel preview deployment for each pull request on the main repository.

## Before you push

Run what CI runs on Linux:

```bash
npm test && npm run lint && npm run build && npm run build:mobile && npm run build:web
```

If you touched the web shell, the service worker, `vercel.json`, shared UI or `src/core`, also run `npm run preflight:web` (see [Web app](web-app.md)). The macOS, Windows and iOS jobs can only run in CI; watch them on your pull request.

## Releases

**The web app** is deployed from `main` by Vercel. A merged pull request is live once that deploy finishes.

**Desktop releases are paused** while the desktop apps are not in use. `.github/workflows/release.yml` only runs when started by hand, so merging to `main` does not bump the version, tag, package or publish. To resume, restore the push triggers noted at the top of that file.

When releases are active, merging to `main` bumps the version, tags, tests, packages Windows and macOS, and publishes a GitHub Release. The bump depends on the merge message:

| Commit or merge message contains | Bump |
| --- | --- |
| (nothing) | patch |
| `bump:minor` | minor |
| `bump:major` | major |

The follow-up `chore(release):` commit is skipped (loop guard). Pushing a `vX.Y.Z` tag by hand also works. The workflow uses the built-in `GITHUB_TOKEN` with `contents: write` to create the release.

Expected release assets:

| Asset | Platform |
| --- | --- |
| `Hourbridge-X.Y.Z-win-x64-Setup.exe` | Windows installer |
| `Hourbridge-X.Y.Z-win-x64-portable.exe` | Windows portable |
| `Hourbridge-X.Y.Z-win-store.appx` | Windows Store package (only when the `WIN_STORE_*` secrets are set) |
| `Hourbridge-X.Y.Z-mac-x64.dmg` / `-mac-arm64.dmg` | macOS (Intel / Apple Silicon) |
| `Hourbridge-X.Y.Z-mac-x64.zip` / `-mac-arm64.zip` | macOS archives (updaters, Homebrew) |

The iOS app is not published by the release workflow: App Store distribution needs a signing identity, so it is archived and uploaded from Xcode (see [iOS](ios.md)). Signing details for the desktop builds are in [Desktop apps](desktop.md).
