// Small wrapper around localStorage (the browser's own key-value storage).
// It can fail in private mode, so every call is wrapped in try/catch.

export function load(key, fallback) {
  try {
    const value = localStorage.getItem(key)
    return value === null ? fallback : JSON.parse(value)
  } catch {
    return fallback
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage unavailable: the app still works, it just won't remember.
  }
}

// Distance in metres between two points (haversine formula).
export function distance(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2
  return 6371000 * 2 * Math.asin(Math.sqrt(a))
}
