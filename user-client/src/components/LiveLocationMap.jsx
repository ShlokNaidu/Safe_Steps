import { useEffect } from "react";
import L from "leaflet";

function LiveLocationMap() {
  useEffect(() => {
    // Initialize the map
    const map = L.map("map").setView([0, 0], 13);

    // Add OpenStreetMap tiles
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
    }).addTo(map);

    // Create a marker for the user
    let userMarker = L.marker([0, 0]).addTo(map);

    // Track position continuously
    if (navigator.geolocation) {
      navigator.geolocation.watchPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;

          // Update marker position
          userMarker.setLatLng([latitude, longitude]);

          // Center map on first detection
          map.setView([latitude, longitude], 15);
        },
        (err) => {
          console.error("Location error:", err);
        },
        {
          enableHighAccuracy: true, // better GPS precision
          maximumAge: 0,            // no cached position
          timeout: 5000,            // fail fast if no response
        }
      );
    } else {
      alert("Geolocation is not supported by your browser.");
    }
  }, []);

  return <div id="map" style={{ height: "100vh", width: "100%" }}></div>;
}

export default LiveLocationMap;