import { PinIcon } from './Icons.jsx'
import { uniqueLines } from '../lib/lines.js'

// One stop in a list: icon, name, direction note and the lines that call there.
export default function StopRow({ stop, routes, extra }) {
  const lines = uniqueLines(stop.routes, routes)
  return (
    <li>
      <a className="stop-row" href={`#/stop/${encodeURIComponent(stop.id)}`}>
        <span className="row-icon"><PinIcon /></span>
        <span className="row-text">
          <span className="stop-name">{stop.name}</span>
          <span className="subtle">
            {[stop.desc, extra].filter(Boolean).join(' · ')}
          </span>
          <span className="badges">
            {lines.slice(0, 8).map((id) => (
              <RouteBadge key={id} route={routes[id]} />
            ))}
            {lines.length > 8 && <span className="more">+{lines.length - 8}</span>}
          </span>
        </span>
      </a>
    </li>
  )
}

export function RouteBadge({ route }) {
  if (!route) return null
  return (
    <span className="badge" style={{ background: route.color, color: route.text }}>
      {route.name}
    </span>
  )
}
