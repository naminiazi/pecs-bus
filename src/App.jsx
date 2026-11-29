import { useEffect, useState } from 'react'
import { TEXT, LANGUAGES } from './i18n.js'
import { load, save } from './lib/storage.js'
import Home from './pages/Home.jsx'
import Stop from './pages/Stop.jsx'

// Files in public/ are served from the site's base path (e.g. /pecs-bus/ on GitHub Pages).
const DATA = import.meta.env.BASE_URL + 'data/'

// Simple routing with the URL hash: "#/stop/12602" opens that stop.
// A hash works on GitHub Pages without any server setup, and the back button works.
function useHashRoute() {
  const [hash, setHash] = useState(window.location.hash)
  useEffect(() => {
    const onChange = () => setHash(window.location.hash)
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  const match = hash.match(/^#\/stop\/(.+)$/)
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
  const stopId = useHashRoute()
  const t = TEXT[lang]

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

  function changeLanguage(code) {
    setLang(code)
    save('lang', code)
  }

  function toggleFavourite(id) {
    const next = favourites.includes(id) ? favourites.filter((f) => f !== id) : [...favourites, id]
    setFavourites(next)
    save('favourites', next)
  }

  const stop = data && stopId ? data.stops.find((s) => s.id === stopId) : null

  return (
    <div className="app">
      <header className="topbar">
        <a href="#/" className="brand">🚌 {t.title}</a>
        <select value={lang} onChange={(e) => changeLanguage(e.target.value)} aria-label="Language">
          {Object.entries(LANGUAGES).map(([code, name]) => (
            <option key={code} value={code}>{name}</option>
          ))}
        </select>
      </header>

      <main>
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
          />
        )}
        {data && !stop && <Home data={data} t={t} favourites={favourites} />}
      </main>

      {data && (
        <footer>
          {t.dataValid}: {formatYmd(data.meta.validFrom)} – {formatYmd(data.meta.validTo)} · {t.source}
        </footer>
      )}
    </div>
  )
}

function formatYmd(ymd) {
  return `${ymd.slice(0, 4)}.${ymd.slice(4, 6)}.${ymd.slice(6, 8)}.`
}
