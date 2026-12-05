## What and why

<!-- What does this change, and why? Link the issue if there is one: "Closes #123". -->

## How it was checked

<!-- What you ran or looked at. Say what you could not check yourself (for example the iOS or macOS builds, which only CI can run on Linux). -->

## Checklist

- [ ] `npm test && npm run lint && npm run build && npm run build:mobile && npm run build:web` pass
- [ ] New or changed behaviour has tests
- [ ] Time logic, if touched, is tested with a half-hour zone, a daylight-saving change in each hemisphere, a zone without daylight saving, and a midnight crossing
- [ ] UI changes checked in both layouts (desktop grid and touch) and both themes
- [ ] Stored state shape unchanged, or bumped with a migration
- [ ] No new third-party scripts, fonts or requests, and the CSP is unchanged (or this was discussed in an issue first)
- [ ] Docs updated if commands, behaviour or setup changed
