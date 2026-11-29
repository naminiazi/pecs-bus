import { useEffect, useState } from 'react'
import { nextDepartures } from '../lib/departures.js'
import { RouteBadge } from '../components/StopRow.jsx'
import { uniqueLines } from '../lib/lines.js'
import { StarIcon } from '../components/Icons.jsx'

export default function Stop({
  stop, data, dataUrl, t, isFavourite, onToggleFavourite, selectedLine, onSelectLine,
}) {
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
    <article className="stop">
      <header className="stop-header">
        <div>
          <h1>{stop.name}</h1>
          {stop.desc && <p className="subtle">{stop.desc}</p>}
        </div>
        <button
          className={`round-button ${isFavourite ? 'active' : ''}`}
          onClick={onToggleFavourite}
          aria-pressed={isFavourite}
          aria-label={isFavourite ? t.removeFavourite : t.addFavourite}
          title={isFavourite ? t.removeFavourite : t.addFavourite}
        >
          <StarIcon filled={isFavourite} />
        </button>
      </header>

      <div className="badges">
        {uniqueLines(stop.routes, data.routes).map((id) => <RouteBadge key={id} route={data.routes[id]} />)}
      </div>

      <h2>{t.departures}</h2>
      {error && <p className="notice">{t.loadError}</p>}
      {!error && !rows && <p className="notice">{t.loading}</p>}
      {rows && upcoming.length === 0 && <p className="notice">{t.noDepartures}</p>}
      {upcoming.length > 0 && (
        <ul className="departures" data-tick={tick}>
          {upcoming.map((d, i) => {
            // A departure is "selected" when its route line is the one on the map.
            const selected = selectedLine?.shapeId === d.shapeId && selectedLine?.routeId === d.routeId
            return (
              <li key={i}>
                <button
                  className={`departure ${selected ? 'selected' : ''}`}
                  onClick={() => onSelectLine(selected ? null : { shapeId: d.shapeId, routeId: d.routeId })}
                  aria-pressed={selected}
                  title={t.showLine}
                >
                  <RouteBadge route={data.routes[d.routeId]} />
                  <span className="headsign">{d.headsign}</span>
                  <span className={`when ${d.minutes <= 5 ? 'soon' : ''}`}>
                    <strong>{d.minutes <= 0 ? t.now : `${d.minutes} ${t.min}`}</strong>
                    <span>{d.time}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <p className="footnote">{t.tapForLine} {t.scheduled}</p>
    </article>
  )
}
