// One stop in a list: name, direction note and the lines that call there.
export default function StopRow({ stop, routes, extra }) {
  return (
    <li>
      <a className="stop-row" href={`#/stop/${encodeURIComponent(stop.id)}`}>
        <span className="stop-name">
          {stop.name}
          {stop.desc && <span className="stop-desc"> · {stop.desc}</span>}
          {extra && <span className="stop-desc"> · {extra}</span>}
        </span>
        <span className="badges">
          {stop.routes.slice(0, 8).map((id) => (
            <RouteBadge key={id} route={routes[id]} />
          ))}
          {stop.routes.length > 8 && <span className="more">+{stop.routes.length - 8}</span>}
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
