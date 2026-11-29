import { useEffect, useMemo, useState } from 'react'
import { TEXT, LANGUAGES } from './i18n.js'
import { load, save, distance } from './lib/storage.js'
import { useUserLocation } from './lib/useUserLocation.js'
import MapView from './components/MapView.jsx'
import SearchBar from './components/SearchBar.jsx'
import Sheet from './components/Sheet.jsx'
import { LocateIcon } from './components/Icons.jsx'
import Home from './pages/Home.jsx'
import Stop from './pages/Stop.jsx'

// Files in public/ are served from the site's base path (e.g. /pecs-bus/ on GitHub Pages).
const DATA = import.meta.env.BASE_URL + 'data/'

function readStopId() {
  const match = window.location.hash.match(/^#\/stop\/(.+)$/)
  return match ? decodeURIComponent(match[1]) : null
}

function defaultLanguage() {
  const browser = (navigator.language || 'hu').slice(0, 2)
  return load('lang', browser in LANGUAGES ? browser : 'hu')
}

export default function App() {
  const [lang, setLang] = useState(defaultLanguage)
  const [data, setData] = useState(null) // { stops, routes, services, meta }
  const [error, setError] = useState(false)
  const [favourites, setFavourites] = useState(() => load('favourites', []))
  const [query, setQuery] = useState('')
  const { position, status: locationStatus, start: startLocation } = useUserLocation()
  const [locateRequest, setLocateRequest] = useState(0) // +1 each time "my location" is tapped
  const [sheetSize, setSheetSize] = useState('peek') // 'peek' | 'full'
  const [stopId, setStopId] = useState(readStopId)
  const [selectedLine, setSelectedLine] = useState(null) // { shapeId, routeId } drawn on the map
  const t = TEXT[lang]

  // The URL hash ("#/stop/12602") decides which stop is open, so the browser's
  // back button and shared links work.
  useEffect(() => {
    const onHashChange = () => {
      setStopId(readStopId())
      setSelectedLine(null) // a line belongs to the stop it was picked at
      setSheetSize('peek') // show the map and the top of the stop card
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  // Load the shared data files once, when the app starts.
  useEffect(() => {
    Promise.all(
      ['stops', 'routes', 'services', 'meta'].map((name) =>
        fetch(DATA + name + '.json').then((r) => {
          if (!r.ok) throw new Error(r.status)
          return r.json()
        }),
      ),
    )
      .then(([stops, routes, services, meta]) => setData({ stops, routes, services, meta }))
      .catch(() => setError(true))
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
    document.title = t.title
  }, [lang, t.title])

  const nearby = useMemo(() => {
    if (!position || !data) return null
    return data.stops
      .map((s) => ({ ...s, metres: distance(position.lat, position.lon, s.lat, s.lon) }))
      .sort((a, b) => a.metres - b.metres)
      .slice(0, 8)
  }, [position, data])

  const stop = data && stopId ? data.stops.find((s) => s.id === stopId) : null

  function openStop(id) {
    setQuery('')
    window.location.hash = `#/stop/${encodeURIComponent(id)}`
  }

  function goHome() {
    setQuery('')
    if (stopId) window.location.hash = '#/'
  }

  function onSearchChange(value) {
    if (stopId) window.location.hash = '#/'
    setQuery(value)
    setSheetSize('full')
  }

  // "My location": start following the user (if not already), centre the map on
  // them, and show the nearby stops list.
  function locate() {
    startLocation()
    setLocateRequest((n) => n + 1)
    if (stopId) window.location.hash = '#/'
  }

  function changeLanguage(code) {
    setLang(code)
    save('lang', code)
  }

  function toggleFavourite(id) {
    const next = favourites.includes(id) ? favourites.filter((f) => f !== id) : [...favourites, id]
    setFavourites(next)
    save('favourites', next)
  }

  const locateButton = (
    <button
      className={`fab ${locationStatus === 'loading' ? 'busy' : ''} ${position ? 'tracking' : ''}`}
      onClick={locate}
      aria-label={t.findNearby}
      title={t.findNearby}
    >
      <LocateIcon />
    </button>
  )

  return (
    <div className="app">
      {data && (
        <MapView
          stops={data.stops}
          selectedId={stopId}
          position={position}
          locateRequest={locateRequest}
          onSelectStop={openStop}
          line={selectedLine && { ...selectedLine, route: data.routes[selectedLine.routeId] }}
          dataUrl={DATA}
        />
      )}

      <SearchBar
        value={stop && !query ? stop.name : query}
        onChange={onSearchChange}
        onFocus={() => stop && setQuery('')}
        showBack={Boolean(stop || query)}
        onBack={goHome}
        t={t}
        lang={lang}
        onLanguageChange={changeLanguage}
      />

      <Sheet size={sheetSize} onSizeChange={setSheetSize} label={t.title} fab={locateButton}>
        {error && <p className="notice">{t.loadError}</p>}
        {!error && !data && <p className="notice">{t.loading}</p>}
        {data && stop && (
          <Stop
            key={stop.id}
            stop={stop}
            data={data}
            dataUrl={DATA}
            t={t}
            isFavourite={favourites.includes(stop.id)}
            onToggleFavourite={() => toggleFavourite(stop.id)}
            selectedLine={selectedLine}
            onSelectLine={(line) => {
              setSelectedLine(line)
              if (line) setSheetSize('peek') // lower the sheet so the line is visible
            }}
          />
        )}
        {data && !stop && (
          <Home
            data={data}
            t={t}
            query={query}
            favourites={favourites}
            nearby={nearby}
            locationStatus={locationStatus}
            onLocate={locate}
          />
        )}
      </Sheet>
    </div>
  )
}
