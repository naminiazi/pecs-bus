"""Turn the official Pécs GTFS timetable into small JSON files for the web app.

Usage:
    python data-pipeline/build_data.py            # download the newest GTFS from Biokom
    python data-pipeline/build_data.py file.zip   # use a zip you already have

Output (in public/data/):
    meta.json               which GTFS file was used, when it is valid
    stops.json              every stop: id, name, direction note, position, lines
    routes.json             every line: short name, colour
    services.json           which days each service runs (calendar + exceptions)
    departures/<stop>.json  every departure from that stop, sorted by time
    shapes/<shape>.json     the street path of one route variant, as [lat, lon] points

Only the Python standard library is used, so no pip install is needed.
"""

import csv
import io
import json
import sys
import urllib.parse
import urllib.request
import zipfile
from collections import defaultdict
from pathlib import Path

BIOKOM_LIST_URL = "https://mobilitas.biokom.hu/inc/ajax.php"
BIOKOM_FILE_URL = "https://mobilitas.biokom.hu/gtfs/"
OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "data"
USER_AGENT = "pecs-bus-data-pipeline (student project)"


def download_latest_gtfs():
    """Ask Biokom for its list of GTFS files and download the newest one."""
    body = urllib.parse.urlencode({"p": json.dumps({"mod": "gtfs_databases"})}).encode()
    request = urllib.request.Request(BIOKOM_LIST_URL, data=body, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=30) as response:
        files = json.load(response)

    # File names are dates like 20261028.zip, so the biggest name is the newest.
    newest = max(f["file"] for f in files)
    print(f"Downloading {newest} from Biokom...")
    request = urllib.request.Request(BIOKOM_FILE_URL + newest, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=60) as response:
        return newest, response.read()


def read_table(zip_file, name):
    """Read one GTFS table (a CSV file inside the zip) as a list of dicts."""
    with zip_file.open(name) as raw:
        text = io.TextIOWrapper(raw, encoding="utf-8-sig")  # utf-8-sig drops a leading BOM
        return list(csv.DictReader(text))


def time_to_seconds(hhmmss):
    """'25:10:00' -> 90600. GTFS times can pass 24:00 for trips after midnight."""
    h, m, s = (int(part) for part in hhmmss.split(":"))
    return h * 3600 + m * 60 + s


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    # separators=(",", ":") removes spaces, so the files are smaller.
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def build(source_name, zip_bytes):
    gtfs = zipfile.ZipFile(io.BytesIO(zip_bytes))

    routes = {r["route_id"]: r for r in read_table(gtfs, "routes.txt")}
    trips = {t["trip_id"]: t for t in read_table(gtfs, "trips.txt")}
    stops = read_table(gtfs, "stops.txt")
    calendar = read_table(gtfs, "calendar.txt")
    calendar_dates = read_table(gtfs, "calendar_dates.txt")

    # --- departures per stop -------------------------------------------------
    # Each departure is a short list instead of a dict to keep files small:
    # [seconds after midnight, route_id, headsign, service_id, shape_id]
    departures = defaultdict(list)
    lines_at_stop = defaultdict(set)
    for row in read_table(gtfs, "stop_times.txt"):
        trip = trips[row["trip_id"]]
        headsign = row["stop_headsign"] or trip["trip_headsign"]
        departures[row["stop_id"]].append(
            [
                time_to_seconds(row["departure_time"]),
                trip["route_id"],
                headsign,
                trip["service_id"],
                trip["shape_id"],
            ]
        )
        lines_at_stop[row["stop_id"]].add(trip["route_id"])

    # Clear out old files so stops that no longer exist don't linger.
    departures_dir = OUT_DIR / "departures"
    if departures_dir.exists():
        for old in departures_dir.glob("*.json"):
            old.unlink()
    for stop_id, rows in departures.items():
        rows.sort()
        write_json(departures_dir / f"{stop_id}.json", rows)

    # --- stops ---------------------------------------------------------------
    def route_sort_key(route_id):
        name = routes[route_id]["route_short_name"]
        digits = "".join(ch for ch in name if ch.isdigit())
        return (int(digits) if digits else 999, name)

    stops_out = [
        {
            "id": s["stop_id"],
            "name": s["stop_name"],
            "desc": s["stop_desc"],  # e.g. "Belváros felé" = towards the city centre
            "lat": round(float(s["stop_lat"]), 6),
            "lon": round(float(s["stop_lon"]), 6),
            "routes": sorted(lines_at_stop[s["stop_id"]], key=route_sort_key),
        }
        for s in stops
        if s["stop_id"] in departures  # skip stops no bus uses
    ]
    stops_out.sort(key=lambda s: (s["name"], s["desc"]))
    write_json(OUT_DIR / "stops.json", stops_out)

    # --- routes --------------------------------------------------------------
    routes_out = {
        route_id: {
            "name": r["route_short_name"],
            "long": r["route_long_name"],
            "color": "#" + (r["route_color"] or "1f6feb"),
            "text": "#" + (r["route_text_color"] or "ffffff"),
        }
        for route_id, r in routes.items()
    }
    write_json(OUT_DIR / "routes.json", routes_out)

    # --- shapes (the street path each trip follows) --------------------------
    # shapes.txt has one row per point. Group the points by shape, sort them
    # into drawing order, and write one small file per shape: [[lat, lon], ...]
    points_by_shape = defaultdict(list)
    for p in read_table(gtfs, "shapes.txt"):
        points_by_shape[p["shape_id"]].append(
            (
                int(p["shape_pt_sequence"]),  # int! as text, "10" would sort before "2"
                round(float(p["shape_pt_lat"]), 5),  # 5 decimals is about 1 metre
                round(float(p["shape_pt_lon"]), 5),
            )
        )

    shapes_dir = OUT_DIR / "shapes"
    if shapes_dir.exists():
        for old in shapes_dir.glob("*.json"):
            old.unlink()
    for shape_id, points in points_by_shape.items():
        points.sort()  # tuples sort by their first item: the sequence number
        write_json(shapes_dir / f"{shape_id}.json", [[lat, lon] for _, lat, lon in points])

    # --- services (which days each service runs) ----------------------------
    weekdays = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
    services = {
        c["service_id"]: {
            "days": [int(c[d]) for d in weekdays],  # Monday first
            "start": c["start_date"],
            "end": c["end_date"],
            "added": [],
            "removed": [],
        }
        for c in calendar
    }
    for cd in calendar_dates:
        service = services.setdefault(
            cd["service_id"], {"days": [0] * 7, "start": "", "end": "", "added": [], "removed": []}
        )
        # exception_type 1 = extra day the service runs, 2 = day it does not run
        service["added" if cd["exception_type"] == "1" else "removed"].append(cd["date"])
    write_json(OUT_DIR / "services.json", services)

    # --- meta ----------------------------------------------------------------
    valid_from = min(s["start"] for s in services.values() if s["start"])
    valid_to = max(s["end"] for s in services.values() if s["end"])
    write_json(OUT_DIR / "meta.json", {"source": source_name, "validFrom": valid_from, "validTo": valid_to})

    print(f"Wrote {len(stops_out)} stops, {len(routes_out)} routes, {len(points_by_shape)} shapes, "
          f"{sum(len(v) for v in departures.values())} departures. Valid {valid_from}-{valid_to}.")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        path = Path(sys.argv[1])
        build(path.name, path.read_bytes())
    else:
        build(*download_latest_gtfs())
