// client/src/pages/MapPage.jsx
import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { MapContainer, TileLayer, Marker, Popup, Circle } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.heat";
import { useIncidents } from "../context/IncidentContext"; // ✅ global state

const MapPage = () => {
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const [position, setPosition] = useState(null); // store live location
  const { incidents, zones } = useIncidents(); // ✅ shared incidents + zones

  useEffect(() => {
    if (!navigator.geolocation) {
      console.error("Geolocation not supported by this browser.");
      return;
    }

    // Get initial location
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setPosition([latitude, longitude]);
      },
      (err) => console.error("Error getting initial location:", err),
      { enableHighAccuracy: true, timeout: 5000 }
    );

    // Keep watching for changes
  const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const newLatLng = [latitude, longitude];
        setPosition(newLatLng);

        if (markerRef.current) {
          markerRef.current.setLatLng(newLatLng);
        }
        if (mapRef.current) {
      // Update view but keep user's current zoom level (don't force zoom)
      mapRef.current.setView(newLatLng);
        }

        console.log("📍 Live location:", latitude, longitude);
      },
      (err) => console.error("Error watching location:", err),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 5000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  return (
    <motion.div
      className="w-full page-wrap"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
    >
      {position ? (
        <div className="w-full max-w-4xl mx-auto">
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-800 mb-4">Live Map</h1>
          <div className="map-small shadow-lg">
          <MapContainer
            center={position}
            zoom={16}
            style={{ width: "100%", height: "100%" }}
            whenCreated={(map) => (mapRef.current = map)}
          >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* ✅ Your Live Location */}
          <Marker
            position={position}
            ref={markerRef}
            icon={L.icon({
              iconUrl: "https://unpkg.com/leaflet/dist/images/marker-icon.png",
              iconSize: [25, 41],
              iconAnchor: [12, 41],
            })}
          >
            <Popup>📍 You are here</Popup>
          </Marker>

          {/* ✅ Reported Incidents */}
          {incidents.map((incident, idx) => (
            <Marker
              key={incident._id ?? incident.id ?? idx}
              position={[incident.lat, incident.lng]}
              icon={L.icon({
                iconUrl:
                  "https://cdn-icons-png.flaticon.com/512/684/684908.png", // 🔴 custom incident icon
                iconSize: [30, 30],
                iconAnchor: [15, 30],
              })}
            >
              <Popup>
                <div>
                  <strong>{incident.name || "Anonymous"}</strong>
                  <br />
                  {incident.description || "No description"}
                  <br />
                  Severity: {incident.severity}
                  <br />
                  <small className="text-xs text-slate-500">{new Date(incident.ts || incident.createdAt || Date.now()).toLocaleString()}</small>
                </div>
              </Popup>
            </Marker>
          ))}
          {/* Danger zones (server-provided preferred) */}
          {(Array.isArray(zones) && zones.length > 0 ? zones : []).map((z, zi) => (
            <Circle
              key={`zone-${zi}-${z.lat}-${z.lng}`}
              center={[z.lat, z.lng]}
              radius={z.radius || 300}
              pathOptions={{ color: 'red', fillColor: 'red', fillOpacity: 0.25 }}
            >
              <Popup>⚠ High Risk Area ({z.count ?? ''})</Popup>
            </Circle>
          ))}
          </MapContainer>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center h-full text-lg font-semibold">
          📡 Fetching your location...
        </div>
      )}
    </motion.div>
  );
};

export default MapPage;
