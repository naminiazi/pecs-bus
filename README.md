# Pécs buses

A fast, mobile-first web app for city bus departures in Pécs, Hungary. Search for a stop (accents optional), or find the stops near you, and see the next buses as exact times. Available in Hungarian, English and German.

**Live:** https://naminiazi.github.io/pecs-bus/

## Why

Riders in Pécs complain that the official app often shows a vague phrase instead of an exact time, loads stops unreliably, and only lets you find a stop if you already know where it is on the map. This app focuses on doing one thing well: *when does my bus leave?*

## How it works

```
Biokom GTFS zip ──► data-pipeline/build_data.py ──► public/data/*.json ──► React app (static, GitHub Pages)
```

1. **Data.** Tüke Busz / Biokom publish the official timetable in [GTFS](https://gtfs.org/), the standard format Google Maps uses: a zip of CSV tables (stops, trips, stop times, calendar).
2. **Pipeline (Python, standard library only).** Downloads the newest file and turns ~166,000 stop times into one small JSON file per stop (about 13 KB each) and one per route shape (about 10 KB each), so a phone loads only what it needs.
3. **App (React + Vite).** Works out the next departures in the browser:
   - which services run today, using the weekly calendar and holiday exceptions
   - trips past midnight (GTFS times like `24:30`) from yesterday's service day
   - always Pécs time (`Europe/Budapest`), whatever the phone's time zone is
4. **Deploy.** A GitHub Actions workflow fetches the newest timetable, then lints, tests, builds and publishes, on every push and every Monday, so the data never goes stale.

Map: Leaflet + OpenStreetMap tiles. No backend, no database, no API keys, and it costs nothing to run.

## Run it locally

Requires Node.js 20+ and Python 3.10+.

```bash
npm install
npm run data   # download the timetable and build public/data/
npm run dev    # http://localhost:5173/pecs-bus/
npm test       # unit tests for the departure logic
```

## Project structure

| Path | What |
|---|---|
| `data-pipeline/build_data.py` | GTFS zip → JSON |
| `src/lib/departures.js` | Calendar + next-departure logic (tested in `departures.test.js`) |
| `src/pages/Home.jsx` | Search, favourites, stops near me |
| `src/pages/Stop.jsx` | Next departures from one stop |
| `src/i18n.js` | Hungarian / English / German text |

## Limitations and roadmap

- Times are **scheduled**, not live. No public real-time feed for Pécs has been found; I've asked the operator.
- [x] Full-screen map with all stops, search bar and bottom sheet
- [x] Tap a departure to draw its bus line on the map
- [ ] Installable app (PWA, works offline)
- [ ] Full-screen departure board mode

## Credits

Timetable data: Biokom Mobilitási Központ / Tüke Busz Zrt. (GTFS). Not affiliated with Tüke Busz. For live tracking, also see [busz.app](https://web.busz.app/).
