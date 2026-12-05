# Security policy

## Reporting a vulnerability

Please **don't** open a public issue for a security problem. Report it privately through GitHub's private vulnerability reporting:

**[Report a vulnerability](https://github.com/iprime2/hourbridge/security/advisories/new)** (repository → *Security* → *Report a vulnerability*)

Include what you found, how to reproduce it, and what an attacker could do with it. You'll get an acknowledgement as soon as the maintainer sees it, and a fix or a plan once it is understood. Credit is given in the advisory unless you'd rather stay anonymous.

## Supported versions

| Version | Supported |
| --- | --- |
| The web app built from `main` | Yes |
| Desktop and iOS builds from `main` | Best effort: desktop releases are paused and the apps are not published |
| Older tags and releases | No |

## What is in scope

Hourbridge has no backend and stores everything on the device, so the most important surfaces are the ones that take outside input:

- **Share links** (`#share=…` in the URL) and **imported settings files**: both are untrusted and must go through `parseShareHash` and `parseSettingsFile`. Anything that gets past them into state, storage or the page is a bug.
- **The web app's Content-Security-Policy** (`vercel.json`, `src/web/index.html`): a way to load third-party code or send data off the device.
- **The Electron app**: escapes from the sandboxed renderer, IPC calls that skip sender or payload validation, or navigation the app should block.
- **The service worker**: serving stale or wrong code across deploys in a way that matters for security.

Dependency advisories are tracked by the OSV and Trivy scans in CI; known, time-limited exceptions are documented in `osv-scanner.toml`.

## Out of scope

- Problems that need an already-compromised device or browser.
- Your own deployment's hosting configuration, if it differs from `vercel.json`.
- Missing or wrong public holidays (please open a normal issue, or fix them upstream in date-holidays).
