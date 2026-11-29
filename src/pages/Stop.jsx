import { useEffect, useState } from 'react'
import { nextDepartures } from '../lib/departures.js'
import { RouteBadge } from '../components/StopRow.jsx'

export default function Stop({ stop, data, dataUrl, t, isFavourite, onToggleFavourite }) {
  const [rows, setRows] = useState(null) // all departures for this stop, from its JSON file
  const [error, setError] = useState(false)
  const [tick, setTick] = useState(0) // changes every 20 s so the list re-calculates

  // Load this stop's departure file. App renders <Stop key={stop.id}>, so opening a
  // different stop creates a fresh component with empty state; no manual reset needed.
  useEffect(() => {
    let cancelled = false // ignore a slow reply if the user already left this stop
    fetch(`${dataUrl}departures/${encodeURIComponent(stop.id)}.json`)
      .then((r) => {
        if (!r.ok) throw new Error(r.status)
        return r.json()
      })
      .then((json) => !cancelled && setRows(json))
      .catch(() => !cancelled && setError(true))
    return () => { cancelled = true }
  }, [stop.id, dataUrl])

  useEffect(() => {
    const timer = setInterval(() => setTick((n) => n + 1), 20000)
    return () => clearInterval(timer)
  }, [])

  const upcoming = rows ? nextDepartures(rows, data.services) : []

  return (
    <>
      <a href="#/" className="back">← {t.back}</a>
      <div className="stop-header">
        <div>
          <h1>{stop.name}</h1>
          {stop.desc && <p className="stop-desc">{stop.desc}</p>}
        </div>
        <button className="button small" onClick={onToggleFavourite} aria-pressed={isFavourite}>
          {isFavourite ? '★ ' + t.removeFavourite : '☆ ' + t.addFavourite}
        </button>
      </div>

      <h2>{t.departures}</h2>
      {error && <p className="notice">{t.loadError}</p>}
      {!error && !rows && <p className="notice">{t.loading}</p>}
      {rows && upcoming.length === 0 && <p className="notice">{t.noDepartures}</p>}
      {upcoming.length > 0 && (
        <ul className="departures" data-tick={tick}>
          {upcoming.map((d, i) => (
            <li key={i}>
              <RouteBadge route={data.routes[d.routeId]} />
              <span className="headsign">{d.headsign}</span>
              <span className="when">
                <strong>{d.minutes <= 0 ? t.now : `${d.minutes} ${t.min}`}</strong>
                <span>{d.time}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="hint">{t.scheduled}</p>
    </>
  )
}
