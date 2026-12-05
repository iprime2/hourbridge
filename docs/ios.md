# iOS app

The iOS app is the same React code in a Capacitor WKWebView, with the touch-first UI from `src/mobile/`: a spreadsheet-style scrolling timeline with sticky headers, bottom sheets for adding cities, settings and per-city actions (including people and days off), 44 pt tap targets, safe-area handling, haptics on selection, the native share sheet (text and an `.ics` attachment), and state mirrored into native Preferences so it survives WebView storage eviction.

## Try the touch UI without a Mac

```bash
npm run dev:mobile   # the touch UI in a browser at http://localhost:5174 (use device emulation)
npm run dev:web      # the web app; narrow the window or use a phone to get the same touch layout
```

## Build and run (macOS only)

**Requirements:** Xcode 26+, and an Apple Developer account for devices and TestFlight. `ios/` targets iOS 15+, uses Swift Package Manager (no CocoaPods), and resolves the plugins from `node_modules`, so run `npm ci` first.

```bash
npm run ios:sync    # build the web layer and copy it into ios/
npm run ios:open    # sync, then open in Xcode
```

**Run it:** `npm run ios:open`, pick a simulator (or your device with a signing team), press ▶.

## Ship it

1. In Xcode → *App* target → *Signing & Capabilities*: choose your team and change the bundle id from the placeholder `com.hourbridge.app` (also update `appId` in `capacitor.config.ts`).
2. Bump *Version* and *Build* (`MARKETING_VERSION` / `CURRENT_PROJECT_VERSION`).
3. *Product → Archive → Distribute App → App Store Connect*, then submit the build from TestFlight.

`ITSAppUsesNonExemptEncryption` is already `false` in `Info.plist`, so uploads skip the export-compliance prompt (the app only uses OS-provided HTTPS and makes no network calls of its own).

The project does not publish to the App Store itself: that needs a paid Apple Developer account and your own signing identity.

## What CI verifies

The `ios_build` job runs `cap sync` and `xcodebuild` for the iOS Simulator on `macos-latest`, with signing disabled. Building the native project is impossible on Linux or Windows, so the web layer, the time logic and the native-adapter boundary are unit-tested locally, and the native compile is verified in CI. If you change anything under `ios/` or `src/mobile/native.ts`, watch that job on your pull request.
