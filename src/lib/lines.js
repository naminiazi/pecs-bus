// Some lines have several route variants with the same number (e.g. two "104"s).
// Keep only the first route id for each visible line number.
export function uniqueLines(routeIds, routes) {
  const seen = new Set()
  return routeIds.filter((id) => {
    const name = routes[id]?.name
    if (!name || seen.has(name)) return false
    seen.add(name)
    return true
  })
}
