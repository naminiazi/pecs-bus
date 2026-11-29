import { useMemo, useState } from 'react'
import { normalize } from '../lib/departures.js'
import { distance } from '../lib/storage.js'
import StopRow from '../components/StopRow.jsx'

export default function Home({ data, t, favourites }) {
  const [query, setQuery] = useState('')
  const [nearby, setNearby] = useState(null) // null | 'loading' | 'error' | [stops]

  // Precompute an accent-free search key for every stop once.
  // useMemo means this only reruns if the stop list changes.
  const searchable = useMemo(
    () => data.stops.map((s) => ({ stop: s, key: normalize(s.name + ' ' + s.desc) })),
    [data.stops],
  )

  const q = normalize(query)
  const results = q
    ? searchable
        .filter((x) => x.key.includes(q))
        // Stops whose name starts with the query come first.
        .sort((a, b) => Number(!a.key.startsWith(q)) - Number(!b.key.startsWith(q)))
        .slice(0, 30)
        .map((x) => x.stop)
    : []

  const favouriteStops = favourites.map((id) => data.stops.find((s) => s.id === id)).filter(Boolean)

  function findNearby() {
    if (!navigator.geolocation) return setNearby('error')
    setNearby('loading')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const list = data.stops
          .map((s) => ({ ...s, metres: distance(coords.latitude, coords.longitude, s.lat, s.lon) }))
          .sort((a, b) => a.metres - b.metres)
          .slice(0, 8)
        setNearby(list)
      },
      () => setNearby('error'),
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  return (
    <>
      <input
        className="search"
        type="search"
        placeholder={t.searchPlaceholder}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        autoFocus
      />

      {q && (
        <ul className="list">
          {results.length === 0 && <li className="notice">{t.noResults}</li>}
          {results.map((s) => <StopRow key={s.id} stop={s} routes={data.routes} />)}
        </ul>
      )}

      {!q && (
        <>
          {favouriteStops.length > 0 && (
            <section>
              <h2>{t.favourites}</h2>
              <ul className="list">
                {favouriteStops.map((s) => <StopRow key={s.id} stop={s} routes={data.routes} />)}
              </ul>
            </section>
          )}

          <section>
            <h2>{t.nearby}</h2>
            {!Array.isArray(nearby) && (
              <button className="button" onClick={findNearby} disabled={nearby === 'loading'}>
                📍 {nearby === 'loading' ? t.locating : t.findNearby}
              </button>
            )}
            {nearby === 'error' && <p className="notice">{t.locationError}</p>}
            {Array.isArray(nearby) && (
              <ul className="list">
                {nearby.map((s) => (
                  <StopRow key={s.id} stop={s} routes={data.routes} extra={`${Math.round(s.metres)} m`} />
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  )
}
