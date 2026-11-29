import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapContainer, TileLayer, Circle, CircleMarker, ZoomControl, useMap, useMapEvents } from 'react-leaflet'
import RouteLine from './RouteLine.jsx'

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
function flyWithOffset(map, point, zoom) {
  const z = Math.max(map.getZoom(), zoom)
  const desktop = window.innerWidth >= 768
  const offset = desktop ? [-210, 0] : [0, window.innerHeight * 0.18]
  const centre = map.unproject(map.project([point.lat, point.lon], z).add(offset), z)
  map.flyTo(centre, z, { duration: 0.6 })
}

// All stops as small dots, but only when zoomed in enough. Zoomed out, 500+ dots
// would hide the streets and any bus line being shown (map apps do the same).
const MIN_STOP_ZOOM = 14

function StopDots({ stops, style, onSelectStop }) {
  const map = useMap()
  const [zoom, setZoom] = useState(() => map.getZoom())
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) })

  if (zoom < MIN_STOP_ZOOM) return null
  return stops.map((s) => (
    <CircleMarker
      key={s.id}
      center={[s.lat, s.lon]}
      radius={zoom >= 16 ? 6 : 4}
      pathOptions={style}
      eventHandlers={{ click: () => onSelectStop(s.id) }}
    />
  ))
}

// Fly to the selected stop whenever it changes.
function FlyToStop({ stop }) {
  const map = useMap()
  useEffect(() => {
    if (stop) flyWithOffset(map, stop, 17)
  }, [stop, map])
  return null
}

// Fly to the user only when they tap "my location" (request goes up by one),
// not every time their position updates; otherwise the map would keep
// jumping while they try to look around.
function FlyToUser({ position, request }) {
  const map = useMap()
  const handled = useRef(0)
  useEffect(() => {
    if (!position || request === handled.current) return
    handled.current = request
    flyWithOffset(map, position, 16)
  }, [position, request, map])
  return null
}

export default function MapView({ stops, selectedId, position, locateRequest, onSelectStop, line, dataUrl }) {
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

      {/* The selected bus line (loads its shape file, then draws it) */}
      {line && <RouteLine line={line} dataUrl={dataUrl} />}

      <StopDots stops={stops} style={stopStyle} onSelectStop={onSelectStop} />

      {selected && (
        <CircleMarker
          center={[selected.lat, selected.lon]}
          radius={10}
          pathOptions={{ color: '#ffffff', fillColor: '#d93025', weight: 3, fillOpacity: 1 }}
        />
      )}

      {position && (
        <>
          {/* Accuracy circle: a real radius in metres, so it shrinks as GPS improves */}
          {position.accuracy < 1500 && (
            <Circle
              center={[position.lat, position.lon]}
              radius={position.accuracy}
              pathOptions={{ color: '#1a73e8', weight: 1, opacity: 0.4, fillColor: '#1a73e8', fillOpacity: 0.12 }}
              interactive={false}
            />
          )}
          <CircleMarker
            center={[position.lat, position.lon]}
            radius={8}
            pathOptions={{ color: '#ffffff', fillColor: '#1a73e8', weight: 3, fillOpacity: 1 }}
            interactive={false}
          />
        </>
      )}

      <FlyToStop stop={selected} />
      <FlyToUser position={position} request={locateRequest} />
    </MapContainer>
  )
}
