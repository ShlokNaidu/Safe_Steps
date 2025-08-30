// client/src/pages/ReportPage.jsx
import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
} from "react-leaflet";
import "leaflet.heat";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useIncidents } from "../context/IncidentContext";
import api from "../api";

// Function to calculate distance between two coordinates in meters
function haversineDistance(coord1, coord2) {
  const R = 6371e3; // Earth radius in meters
  const toRad = (deg) => (deg * Math.PI) / 180;

  const lat1 = toRad(coord1[0]);
  const lat2 = toRad(coord2[0]);
  const dLat = toRad(coord2[0] - coord1[0]);
  const dLon = toRad(coord2[1] - coord1[1]);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // in meters
}

const ReportPage = () => {
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const { incidents, setIncidents, zones } = useIncidents();
  const [position, setPosition] = useState(null); // live user location
  const [incident, setIncident] = useState(""); // incident description
  // const [incidents, setIncidents] = useState([]); // list of reported incidents
  const [riskAreas, setRiskAreas] = useState([]); // list of high-risk circles
  const [toast, setToast] = useState({ show: false, msg: "", type: "info" });
  const toastTimerRef = useRef(null);

  // 📡 Track user location
  useEffect(() => {
    if (!navigator.geolocation) {
      console.error("Geolocation not supported by this browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setPosition([latitude, longitude]);
      },
      (err) => console.error("Error getting initial location:", err),
      { enableHighAccuracy: true, timeout: 5000 }
    );

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const newLatLng = [latitude, longitude];
        setPosition(newLatLng);

        if (markerRef.current) {
          markerRef.current.setLatLng(newLatLng);
        }
        if (mapRef.current) {
          mapRef.current.setView(newLatLng, 17);
        }
      },
      (err) => console.error("Error watching location:", err),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 5000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // Disable body scroll while this page is active
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev || '';
    };
  }, []);

  // 📍 Handle incident submit (optimistic + POST to server)
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!position) {
      alert("Fetching location...");
      return;
    }

    const now = Date.now();
    const newIncident = {
      description: incident,
      lat: position[0],
      lng: position[1],
      ts: now,
    };

    // optimistic UI
    const tempId = `temp-${Date.now()}`;
    const optimistic = { ...newIncident, _id: tempId };
    setIncidents((prev) => {
      const updated = [...prev, optimistic];
      detectHighRiskAreas(updated);
      return updated;
    });
    setIncident("");
    // show submitting toast
    showToast("Submitting report…", "info");
    try {
      const res = await api.post("/incidents", newIncident);
      if (res.data && res.data.success && res.data.data) {
        const saved = res.data.data;
        setIncidents((prev) => {
          // replace temp item
          const replaced = prev.map((it) => (it._id === tempId ? saved : it));
          // dedupe by _id
          const seen = new Set();
          return replaced.filter((it) => {
            const id = it._id || it.id || JSON.stringify(it);
            if (seen.has(String(id))) return false;
            seen.add(String(id));
            return true;
          });
        });
        showToast("Report submitted", "success");
      } else {
        showToast("Server did not confirm save", "error");
      }
    } catch (err) {
      console.error("Failed to save incident:", err);
      showToast("Failed to save — offline. Saved locally only.", "error");
    }
  };

  function showToast(msg, type = "info", duration = 3500) {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ show: true, msg, type });
    toastTimerRef.current = setTimeout(() => {
      setToast((t) => ({ ...t, show: false }));
    }, duration);
  }

  // ⚠ Detect clusters & mark risk areas
  const detectHighRiskAreas = (incidentList) => {
    const newRiskAreas = [];

    for (let i = 0; i < incidentList.length; i++) {
    const latI = Number(incidentList[i]?.lat);
    const lngI = Number(incidentList[i]?.lng);
    if (!isFinite(latI) || !isFinite(lngI)) continue;

    let cluster = [incidentList[i]];
      for (let j = 0; j < incidentList.length; j++) {
        if (i !== j) {
      const latJ = Number(incidentList[j]?.lat);
      const lngJ = Number(incidentList[j]?.lng);
      if (!isFinite(latJ) || !isFinite(lngJ)) continue;
      const dist = haversineDistance([latI, lngI], [latJ, lngJ]);
      if (dist <= 300) cluster.push(incidentList[j]);
        }
      }

      // If 3 or more reports in a cluster → mark risk area
      if (cluster.length >= 3) {
        const avgLat =
          cluster.reduce((sum, c) => sum + c.lat, 0) / cluster.length;
        const avgLng =
          cluster.reduce((sum, c) => sum + c.lng, 0) / cluster.length;

        newRiskAreas.push({ lat: avgLat, lng: avgLng });
      }
    }

    setRiskAreas(newRiskAreas);
  };

  // Recompute risk areas when incidents are loaded/updated (runs after initial fetch)
  useEffect(() => {
    if (Array.isArray(incidents) && incidents.length > 0) {
      detectHighRiskAreas(incidents);
    } else {
      setRiskAreas([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incidents]);

  // 🧑 Custom icons
  const userIcon = L.icon({
    iconUrl: "https://cdn-icons-png.flaticon.com/512/149/149071.png",
    iconSize: [30, 30],
    iconAnchor: [15, 30],
  });

  const incidentIcon = L.icon({
    iconUrl: "https://cdn-icons-png.flaticon.com/512/484/484167.png",
    iconSize: [30, 30],
    iconAnchor: [15, 30],
  });

  // 🔥 Heatmap effect
  useEffect(() => {
    if (!mapRef.current || incidents.length === 0) return;

    const heat = L.heatLayer(
      incidents.map((i) => [i.lat, i.lng, 1]), // lat, lng, intensity
      { radius: 25, blur: 15, maxZoom: 17 }
    ).addTo(mapRef.current);

    return () => {
      mapRef.current.removeLayer(heat); // cleanup
    };
  }, [incidents]);

  return (
    <motion.div
      className="flex flex-col items-center p-6 space-y-6"
      style={{ height: 'calc(100vh - 120px)', overflow: 'hidden' }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
    >
      {/* Report Form */}
      <motion.form
        onSubmit={handleSubmit}
        className="w-full max-w-xl bg-white rounded-2xl shadow-lg p-6 space-y-4"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
      >
        <h2 className="text-2xl font-bold text-gray-800">🚨 Report an Incident</h2>
        <textarea
          value={incident}
          onChange={(e) => setIncident(e.target.value)}
          placeholder="Describe the incident..."
          className="w-full h-24 p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400 resize-none"
          required
        />
        <button
          type="submit"
          className="w-full bg-red-500 hover:bg-red-600 text-white py-2 px-4 rounded-xl shadow-md transition duration-300"
        >
          Submit Report
        </button>
      </motion.form>

      {/* Map Section */}
      <motion.div
        className="w-full max-w-4xl rounded-2xl overflow-hidden shadow-lg map-small mx-auto"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        {position ? (
          <MapContainer
            center={position}
            zoom={17}
            style={{ width: "100%", height: "100%" }}
            whenCreated={(map) => (mapRef.current = map)}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {/* User's live location */}
            <Marker position={position} ref={markerRef} icon={userIcon}>
              <Popup>📍 You are here</Popup>
            </Marker>

            {/* Reported incidents */}
                    {incidents.map((i, idx) => (
                      <Marker key={i._id ?? i.id ?? idx} position={[i.lat, i.lng]} icon={incidentIcon}>
                        <Popup>
                          <div>
                            <b>Incident:</b> {i.description}
                            <br />
                            <small>
                              Lat: {Number(i.lat).toFixed(4)}, Lng: {Number(i.lng).toFixed(4)}
                            </small>
                            <br />
                            <small className="text-xs text-slate-500">{new Date(i.ts || i.createdAt || Date.now()).toLocaleString()}</small>
                          </div>
                        </Popup>
                      </Marker>
                    ))}

            {/* High-risk areas (prefer server zones if available) */}
            {(Array.isArray(zones) && zones.length > 0 ? zones : riskAreas).map((area, idx) => (
              <Circle
                key={area.id ?? area.lat + '-' + area.lng + '-' + idx}
                center={[area.lat, area.lng]}
                radius={area.radius || 300}
                pathOptions={{ color: "red", fillColor: "red", fillOpacity: 0.3 }}
              >
                <Popup>⚠ High Risk Area</Popup>
              </Circle>
            ))}
          </MapContainer>
        ) : (
          <div className="flex items-center justify-center h-full text-lg font-semibold">
            📡 Fetching your location...
          </div>
        )}
      </motion.div>
      {/* Toast notification */}
      {toast.show && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 toast-fixed"
        >
          <div
            className={`px-4 py-2 rounded-lg shadow-md text-white max-w-xs break-words ${
              toast.type === "success"
                ? "bg-green-600"
                : toast.type === "error"
                ? "bg-red-600"
                : "bg-gray-700"
            }`}
          >
            {toast.msg}
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default ReportPage;

