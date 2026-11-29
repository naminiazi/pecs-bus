// Works out the next departures from one stop, using the GTFS calendar.
//
// Key ideas:
// - A "service" (e.g. "M" = weekdays, "SZ" = Saturdays) says on which days a trip runs.
//   calendar.txt gives the normal weekly pattern; calendar_dates.txt adds or removes
//   single days (holidays). Both are in services.json.
// - Times are seconds after midnight of the *service day*. A trip at "24:30" belongs to
//   yesterday's service day but leaves at 00:30 today, so we also check yesterday.
// - Pécs time is always Europe/Budapest, even if the phone is set to another time zone.

const DAY = 24 * 60 * 60

// Current date and time in Pécs: { ymd: "20261129", seconds: 51300 }
export function pecsNow(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Budapest',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  )
  return {
    ymd: parts.year + parts.month + parts.day,
    seconds: Number(parts.hour) * 3600 + Number(parts.minute) * 60 + Number(parts.second),
  }
}

// "20261129" -> Date at midnight UTC (used only for day arithmetic)
function ymdToDate(ymd) {
  return new Date(Date.UTC(+ymd.slice(0, 4), +ymd.slice(4, 6) - 1, +ymd.slice(6, 8)))
}

function dateToYmd(d) {
  return d.toISOString().slice(0, 10).replaceAll('-', '')
}

export function addDays(ymd, n) {
  const d = ymdToDate(ymd)
  d.setUTCDate(d.getUTCDate() + n)
  return dateToYmd(d)
}

// Does this service run on this date?
export function runsOn(service, ymd) {
  if (!service) return false
  if (service.removed.includes(ymd)) return false
  if (service.added.includes(ymd)) return true
  if (!service.start || ymd < service.start || ymd > service.end) return false
  const mondayFirst = (ymdToDate(ymd).getUTCDay() + 6) % 7 // JS: Sunday=0 -> make Monday=0
  return service.days[mondayFirst] === 1
}

// rows: [[seconds, routeId, headsign, serviceId, shapeId], ...] from departures/<stop>.json
// Returns the next `limit` departures: { time, routeId, headsign, shapeId, minutes }
export function nextDepartures(rows, services, now = pecsNow(), limit = 12) {
  const yesterday = addDays(now.ymd, -1)
  const result = []

  for (const [seconds, routeId, headsign, serviceId, shapeId] of rows) {
    const service = services[serviceId]
    // Today's service day
    if (seconds >= now.seconds && runsOn(service, now.ymd)) {
      result.push({ seconds, routeId, headsign, shapeId })
    }
    // Yesterday's service day, trips running past midnight
    if (seconds >= DAY && seconds - DAY >= now.seconds && runsOn(service, yesterday)) {
      result.push({ seconds: seconds - DAY, routeId, headsign, shapeId })
    }
  }

  result.sort((a, b) => a.seconds - b.seconds)
  return result.slice(0, limit).map((d) => ({
    ...d,
    time: formatTime(d.seconds),
    minutes: Math.floor((d.seconds - now.seconds) / 60),
  }))
}

// 90600 -> "01:10" (wraps past midnight)
export function formatTime(seconds) {
  const s = ((seconds % DAY) + DAY) % DAY
  const h = String(Math.floor(s / 3600)).padStart(2, '0')
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
  return `${h}:${m}`
}

// "Széchenyi tér" -> "szechenyi ter", so searching without accents works.
export function normalize(text) {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}
