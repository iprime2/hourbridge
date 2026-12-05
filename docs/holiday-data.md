# Public-holiday data

Hourbridge shows public holidays for every city on screen, offline, for 205 countries from 2025 to 2030. The data is generated once and committed, so the app never fetches holidays from anyone at run time.

## How it is built

The app ships generated, per-country files in `src/core/holidayData/`: one small JSON file per country, plus `zones.json` (the timezone → country table) and `meta.json`. Each country's file is loaded by a dynamic `import()` the first time a city in that country is on screen, so the holiday library itself is never part of the app. On the web the files are emitted to `assets/holidays/` and are cached by the service worker when first used rather than at install (there are about 200 of them and a visitor needs a handful).

```bash
npm run generate:holidays                          # years 2025–2030, tz files from /usr/share/zoneinfo
npm run generate:holidays -- --from 2026 --to 2031 # move the window (do this before the last year runs out)
```

The generator (`scripts/generate-holidays.mjs`) reads rules from the `date-holidays` devDependency and the timezone → country mapping from the system tz database (`zone.tab`, `tzdata.zi`, `iso3166.tab`; set `TZDIR` to use another copy). It keeps only public holidays, in English where the source has it. The output is deterministic; builds, CI and Vercel never run the generator.

Run it again when `date-holidays` or tzdata moves, and **never edit anything in `holidayData/` by hand**. `holidayData.test.ts` checks the files' shape, ranges and a few holidays everyone knows, so a bad regeneration fails before it ships.

## Rules the app follows

- A city's country comes from its IANA zone (`Europe/Vaduz` is Liechtenstein, not Switzerland).
- A holiday belongs to the city's **own** calendar date at that moment, so the tile after midnight in Tokyo is already the next day there.
- A holiday in another city makes that city unavailable in the planner. A holiday at home is a day off unless you turn that off in Settings.
- Coverage is reported honestly: Settings says when a country's data is partial or missing, and the Upcoming holidays panel says why a list is empty. The app never shows "no holidays" where it simply has no data.

## Known gaps

- **India is partial.** Only the fixed-date national holidays (Republic Day, Independence Day, Gandhi Jayanti and so on) are in the data. Festival holidays such as Holi, Diwali and Eid move every year and differ by state, and the source does not have them yet. Users can add them as their own days off.
- **42 countries have no data** in the source (Nepal, for example). They show no holidays, and Settings says so.
- UTC and `Etc/*` zones belong to no country and never show holidays.
- Outside the generated years nothing is shown.

Improving coverage upstream in [date-holidays](https://github.com/commenthol/date-holidays) is the best way to fix a missing country; once it lands there, regenerating here picks it up.

## Licence and credit

The holiday data comes from [date-holidays](https://github.com/commenthol/date-holidays) (code ISC; holiday data [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) © the date-holidays contributors), and the timezone → country mapping from the IANA tz database (public domain). CC BY asks for attribution: keep this credit, and the one in the README, if you redistribute the data.
