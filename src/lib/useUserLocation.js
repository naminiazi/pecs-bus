import { useCallback, useEffect, useRef, useState } from 'react'

// A custom React hook: keeps track of the user's live position.
//
// - start() asks for permission (first time only) and then follows the user with
//   watchPosition, which calls us again every time the phone's position changes.
// - If the user already allowed location on an earlier visit, tracking starts
//   by itself when the app opens, without asking again.
//
// position: { lat, lon, accuracy } or null. accuracy is a radius in metres.
// status:   null | 'loading' | 'denied' | 'unavailable'
export function useUserLocation() {
  const [position, setPosition] = useState(null)
  const [status, setStatus] = useState(null)
  const watchId = useRef(null)

  const start = useCallback(() => {
    if (watchId.current !== null) return // already following
    if (!('geolocation' in navigator)) {
      setStatus('unavailable')
      return
    }
    setStatus('loading')
    watchId.current = navigator.geolocation.watchPosition(
      ({ coords }) => {
        setPosition({ lat: coords.latitude, lon: coords.longitude, accuracy: coords.accuracy })
        setStatus(null)
      },
      (error) => {
        // 1 = permission denied: stop for good. Other errors (no GPS fix yet,
        // timeout) are usually temporary, so keep watching.
        if (error.code === 1) {
          navigator.geolocation.clearWatch(watchId.current)
          watchId.current = null
          setStatus('denied')
        } else {
          setStatus((s) => (s === 'loading' ? 'unavailable' : s))
        }
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    )
  }, [])

  useEffect(() => {
    // The Permissions API lets us check without showing a prompt.
    navigator.permissions
      ?.query({ name: 'geolocation' })
      .then((result) => {
        if (result.state === 'granted') start()
      })
      .catch(() => {}) // not supported in this browser: wait for the button

    return () => {
      if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current)
    }
  }, [start])

  return { position, status, start }
}
