import { useEffect, useState } from 'react'
import { Polyline, useMap } from 'react-leaflet'

// Shapes already downloaded this visit, so tapping the same line again is instant.
const cache = new Map()

// Draws one route variant on the map and zooms the map to fit it.
// line: { shapeId, route: { color, ... } }
export default function RouteLine({ line, dataUrl }) {
  const map = useMap()
  const [loaded, setLoaded] = useState(null) // { shapeId, points } once the file arrives

  useEffect(() => {
    let cancelled = false // ignore the reply if the user picked another line meanwhile
    const cached = cache.get(line.shapeId)
    const request = cached
      ? Promise.resolve(cached)
      : fetch(`${dataUrl}shapes/${encodeURIComponent(line.shapeId)}.json`).then((r) => {
          if (!r.ok) throw new Error(r.status)
          return r.json()
        })

    request
      .then((points) => {
        cache.set(line.shapeId, points)
        if (cancelled) return
        setLoaded({ shapeId: line.shapeId, points })

        // Fit the whole line on screen, keeping it clear of the sheet or side panel.
        const desktop = window.innerWidth >= 768
        map.flyToBounds(points, {
          paddingTopLeft: desktop ? [440, 40] : [24, 80],
          paddingBottomRight: desktop ? [40, 40] : [24, window.innerHeight * 0.45],
          duration: 0.6,
        })
      })
      .catch(() => {}) // no line drawn; the departures list still works

    return () => { cancelled = true }
  }, [line.shapeId, dataUrl, map])

  // Only draw once the file for *this* line has arrived (not the previous one's points).
  if (!loaded || loaded.shapeId !== line.shapeId) return null

  const color = line.route?.color || '#1a73e8'
  return (
    <>
      {/* A wider white line underneath acts as an outline, like on map apps */}
      <Polyline positions={loaded.points} pathOptions={{ color: '#ffffff', weight: 9, opacity: 0.9 }} interactive={false} />
      <Polyline positions={loaded.points} pathOptions={{ color, weight: 5, opacity: 1 }} interactive={false} />
    </>
  )
}
