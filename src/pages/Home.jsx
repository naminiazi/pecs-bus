import { useMemo } from 'react'
import { normalize } from '../lib/departures.js'
import StopRow from '../components/StopRow.jsx'
import { LocateIcon } from '../components/Icons.jsx'

export default function Home({ data, t, query, favourites, nearby, locationStatus, onLocate }) {
  // Precompute an accent-free search key for every stop once.
  // useMemo means this only reruns if the stop list changes.
  const searchable = useMemo(
    () => data.stops.map((s) => ({ stop: s, key: normalize(s.name + ' ' + s.desc) })),
    [data.stops],
  )

  const q = normalize(query)
  if (q) {
    const results = searchable
      .filter((x) => x.key.includes(q))
      // Stops whose name starts with the query come first.
      .sort((a, b) => Number(!a.key.startsWith(q)) - Number(!b.key.startsWith(q)))
      .slice(0, 40)
      .map((x) => x.stop)
    return (
      <ul className="list">
        {results.length === 0 && <li className="notice">{t.noResults}</li>}
        {results.map((s) => <StopRow key={s.id} stop={s} routes={data.routes} />)}
      </ul>
    )
  }

  const favouriteStops = favourites.map((id) => data.stops.find((s) => s.id === id)).filter(Boolean)
  const { validFrom, validTo } = data.meta

  return (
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
        {nearby ? (
          <ul className="list">
            {nearby.map((s) => (
              <StopRow key={s.id} stop={s} routes={data.routes} extra={`${Math.round(s.metres)} m`} />
            ))}
          </ul>
        ) : (
          <button className="chip" onClick={onLocate} disabled={locationStatus === 'loading'}>
            <LocateIcon />
            {locationStatus === 'loading' ? t.locating : t.findNearby}
          </button>
        )}
        {locationStatus === 'denied' && <p className="notice">{t.locationDenied}</p>}
        {locationStatus === 'unavailable' && <p className="notice">{t.locationError}</p>}
      </section>

      <p className="footnote">
        {t.dataValid}: {formatYmd(validFrom)} – {formatYmd(validTo)}
        <br />
        {t.source}
      </p>
    </>
  )
}

function formatYmd(ymd) {
  return `${ymd.slice(0, 4)}.${ymd.slice(4, 6)}.${ymd.slice(6, 8)}.`
}
