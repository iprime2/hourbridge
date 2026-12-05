# Desktop apps (macOS and Windows)

The desktop apps are Electron builds of the same planner, with a few extras: an always-on-top widget, a menu-bar clock on macOS, and a native menu. Releases of the desktop apps are currently paused (see [CI and releases](ci-and-releases.md)); you can still build and run them yourself.

## Run it

```bash
npm run dev    # Electron and Vite with hot reload
```

The first run downloads the Electron binary (about 100 MB); `npm install` no longer does, since Electron 43. The desktop apps need macOS 13 or later, or 64-bit Windows 10 or later.

On WSL without a GUI, use WSLg or `xvfb-run`; hardware acceleration is disabled on Linux to improve WSL compatibility.

### Desktop widget

Click **Widget** in the toolbar (or *View → Show Widget*, `⇧⌘W`). It shows live times for the same cities. **Pinned** toggles always-on-top, **Main** focuses the main window, **×** closes it. It is a second window inside the same app, not a separate download.

### macOS extras

- Native menu (File / Edit / View / Window / Help) with shortcuts, hidden-inset title bar, keeps running after the window closes.
- Menu-bar clock showing your home time, with a dropdown of every city (*File → Show Time in Menu Bar*).
- The widget floats over full-screen apps and follows you across Spaces; optional *Launch at Login*; window position remembered.

## Package

electron-builder is configured in `electron-builder.cjs`. Artifacts land in `release/`. Every `dist*` script passes `--publish never`.

```bash
npm run build           # desktop bundles → out/
npm run pack            # unpacked app for the current OS (fast check)
npm run dist            # installer for the current OS
npm run dist:win        # Windows NSIS + portable   (run on Windows or CI)
npm run dist:win:store  # Windows Store AppX        (run on Windows or CI)
npm run dist:mac        # macOS dmg + zip, x64 + arm64 (run on macOS or CI)
```

Package Windows targets on Windows and macOS targets on macOS. Only the Electron main, preload and renderer bundles and `luxon` ship inside the app; React and Capacitor are bundled at build time.

### Icons and brand assets

All raster assets come from one definition in `scripts/lib/brand.mjs`:

```bash
npm run generate:icons
```

It writes `build/icon.png`, `build/icon-mac.png` (inset for the macOS icon grid), the Windows Store tiles in `build/appx/`, the App Store icon (1024², no alpha, as Apple requires) and light and dark launch images in `ios/`. Keep the mark in sync with `src/ui/Logo.tsx`.

## macOS signing and notarization

Builds are **unsigned by default**, so CI needs no Apple secrets, and macOS Gatekeeper blocks freshly downloaded unsigned apps ([#7](https://github.com/iprime2/hourbridge/issues/7)). Signing and notarizing needs a paid Apple Developer Program membership, which this project does not use; until someone does, use the [web app](web-app.md) or follow *First launch* below. `electron-builder.cjs` switches on signing automatically when credentials are present:

| Env var or repository secret | Purpose |
| --- | --- |
| `MAC_CSC_LINK` → `CSC_LINK` | Developer ID Application certificate (`.p12`, base64 or path) |
| `MAC_CSC_KEY_PASSWORD` → `CSC_KEY_PASSWORD` | Certificate password |
| `APPLE_ID` | Apple ID used for notarization |
| `APPLE_APP_SPECIFIC_PASSWORD` | App-specific password for that Apple ID |
| `APPLE_TEAM_ID` | Team ID; its presence also enables notarization |

With `CSC_LINK` set the app is signed with the hardened runtime and `build/entitlements.mac.plist` (only the JIT and executable-memory exceptions Electron's V8 needs). With `APPLE_TEAM_ID` too, it is notarized. Never commit certificates; `.gitignore` blocks `*.p12`, `*.cer`, `*.mobileprovision` and `AuthKey_*.p8`.

### First launch on macOS (unsigned builds)

Downloaded builds show *"Apple could not verify 'Hourbridge' is free of malware…"* with only **Done** and **Move to Bin**. That is Gatekeeper reacting to the missing signature, not a broken app. To open it once:

**macOS 15 Sequoia and later** (the Control-click → Open shortcut was removed):

1. Open the app, then click **Done** (not *Move to Bin*).
2. Go to **System Settings → Privacy & Security** and scroll to *Security*.
3. Next to *"Hourbridge" was blocked…*, click **Open Anyway**, authenticate, then **Open**.

Or, from Terminal, remove the download quarantine flag:

```bash
xattr -dr com.apple.quarantine "/Applications/Hourbridge.app"
```

**macOS 14 and earlier:** Control-click the app → **Open** → **Open**.

Not included yet: auto-update. It needs a signed build and a publish target (`electron-updater`); the `zip` target is already produced for it.

## Microsoft Store

Store packaging uses electron-builder's **AppX** target. In electron-builder 26.15.3 a dedicated MSIX target is not available, so use AppX; the Store accepts it and re-signs on submission.

### Partner Center setup

1. Create a [Microsoft Partner Center](https://partner.microsoft.com/) developer account.
2. Reserve the app name.
3. On the app's **Product identity** page, copy:
   - **Package/Identity/Name** → `WIN_STORE_IDENTITY_NAME` (for example `YourPublisher.Hourbridge`)
   - **Publisher** (`CN=...`) → `WIN_STORE_PUBLISHER`
   - **Publisher display name** → `WIN_STORE_PUBLISHER_DISPLAY_NAME`
4. Optionally set `WIN_STORE_APPLICATION_ID` and `WIN_STORE_DISPLAY_NAME`.

The identity defaults in `electron-builder.cjs` are placeholders (publisher `CN=ms`, identity `YourPublisher.Hourbridge`) so the build can run anywhere. A package built with them is unsigned and cannot be installed or submitted, so the release workflow builds and attaches the `.appx` **only when the three `WIN_STORE_*` secrets above are set**. Pull requests still build a placeholder package on Windows (`win_package`) and inspect it, so the config, tiles and SDK tooling keep working.

### Build the Store package (Windows only)

AppX packaging needs the Windows SDK; it is not supported on Linux.

```bash
export WIN_STORE_IDENTITY_NAME="YourPublisher.Hourbridge"
export WIN_STORE_PUBLISHER="CN=Your Certificate Subject"
export WIN_STORE_PUBLISHER_DISPLAY_NAME="Your Publisher"
npm run dist:win:store
```

Output: `release/Hourbridge-<version>-win-store.appx`.

**Tiles:** `build/appx/` holds 30 images generated by `npm run generate:icons`: every display scale (100/125/150/200/400 %) of the four tiles, plus the taskbar target sizes (16–256 px, plated and unplated). Only qualified names (`*.scale-*`, `*.targetsize-*`) are kept: electron-builder indexes them with `makepri` into `resources.pri`, and a bare-named file would compete with its `scale-100` sibling. Don't hand-add unqualified tiles.

**Capability:** Electron apps need `runFullTrust`, which electron-builder always adds. Partner Center asks you to justify this restricted capability when you submit.

## Signing by channel

| Channel | Package | Signing |
| --- | --- | --- |
| GitHub Releases (Windows) | NSIS `Setup.exe` and portable `.exe` | Unsigned unless you add an Authenticode certificate (`CSC_LINK` / `WIN_CSC_LINK`) |
| GitHub Releases (macOS) | `.dmg` and `.zip` | Unsigned unless the macOS secrets above are set |
| Microsoft Store | AppX | The Store re-signs after submission |
