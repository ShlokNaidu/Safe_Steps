import { useEffect, useRef, useState } from "react";

const GEO_OPTS = {
  enableHighAccuracy: true,
  timeout: 20000,
  maximumAge: 0
};

/**
 * useLiveLocation
 * - Provides current position and an active watch that updates as the user moves.
 * - Returns { position, error, start, stop, watching }
 */
export default function useLiveLocation() {
  const [position, setPosition] = useState(null); // { lat, lng, accuracy }
  const [error, setError] = useState(null);
  const watchIdRef = useRef(null);
  const [watching, setWatching] = useState(false);

  // Start watching position (hoisted so it can be called from useEffect)
  function start() {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by this browser.");
      return;
    }
    if (watchIdRef.current !== null) return; // already watching
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        setPosition({ lat: latitude, lng: longitude, accuracy });
        setError(null);
      },
      (err) => setError(err.message),
      GEO_OPTS
    );
    setWatching(true);
  }

  // Stop watching position
  function stop() {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setWatching(false);
  }

  useEffect(() => {
    // Try immediate current position to get an initial fix
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        setPosition({ lat: latitude, lng: longitude, accuracy });
      },
      (err) => setError(err.message),
      GEO_OPTS
    );

    // Auto-start a watch
    start();

    return () => stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { position, error, start, stop, watching };
}