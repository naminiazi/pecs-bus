import { useEffect, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapContainer, TileLayer, CircleMarker, ZoomControl, useMap } from 'react-leaflet'

const PECS_CENTRE = [46.0727, 18.2323]

// OpenStreetMap's own tiles: free, no API key, attribution required.
// Fine for a small project; see https://operations.osmfoundation.org/policies/tiles/
// Dark mode reuses the same tiles with a CSS colour inversion (see .map-dark in index.css).
const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'

// Drawing 500+ stops on one <canvas> is much faster than 500 SVG elements.
// tolerance makes the small dots easier to tap with a finger.
const renderer = L.canvas({ tolerance: 8 })

function usePrefersDark() {
  const query = '(prefers-color-scheme: dark)'
  const [dark, setDark] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const onChange = (e) => setDark(e.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])
  return dark
}

// Moves the map to a point. The point is shifted so it is not hidden
// behind the bottom sheet (phone) or the side panel (desktop).
function FlyTo({ point, zoom }) {
  const map = useMap()
  useEffect(() => {
    if (!point) return
    const z = Math.max(map.getZoom(), zoom)
    const desktop = window.innerWidth >= 768
    const offset = desktop ? [-210, 0] : [0, window.innerHeight * 0.18]
    const centre = map.unproject(map.project([point.lat, point.lon], z).add(offset), z)
    map.flyTo(centre, z, { duration: 0.6 })
  }, [point, zoom, map])
  return null
}

export default function MapView({ stops, selectedId, position, onSelectStop }) {
  const dark = usePrefersDark()
  const selected = stops.find((s) => s.id === selectedId)

  const stopStyle = dark
    ? { color: '#9aa0a6', fillColor: '#202124', weight: 2, fillOpacity: 1 }
    : { color: '#5f6368', fillColor: '#ffffff', weight: 2, fillOpacity: 1 }

  return (
    <MapContainer
      className={dark ? 'map map-dark' : 'map'}
      center={PECS_CENTRE}
      zoom={14}
      minZoom={11}
      maxZoom={19}
      zoomControl={false}
      renderer={renderer}
    >
      <TileLayer url={TILES} attribution={ATTRIBUTION} maxZoom={19} />
      <ZoomControl position="bottomright" />

      {stops.map((s) => (
        <CircleMarker
          key={s.id}
          center={[s.lat, s.lon]}
          radius={5}
          pathOptions={stopStyle}
          eventHandlers={{ click: () => onSelectStop(s.id) }}
        />
      ))}

      {selected && (
        <CircleMarker
          center={[selected.lat, selected.lon]}
          radius={10}
          pathOptions={{ color: '#ffffff', fillColor: '#d93025', weight: 3, fillOpacity: 1 }}
        />
      )}

      {position && (
        <>
          <CircleMarker
            center={[position.lat, position.lon]}
            radius={22}
            pathOptions={{ stroke: false, fillColor: '#1a73e8', fillOpacity: 0.15 }}
            interactive={false}
          />
          <CircleMarker
            center={[position.lat, position.lon]}
            radius={8}
            pathOptions={{ color: '#ffffff', fillColor: '#1a73e8', weight: 3, fillOpacity: 1 }}
            interactive={false}
          />
        </>
      )}

      <FlyTo point={selected} zoom={17} />
      <FlyTo point={position} zoom={16} />
    </MapContainer>
  )
}
