// PanicPage.jsx
import React from "react";
import { motion } from "framer-motion";
import useLiveLocation from "../hooks/useLiveLocation";
import { fixLeafletIcons } from "../leafletIconFix";
import "leaflet/dist/leaflet.css";

/**
 * Panic page:
 * - Uses the live location hook to retrieve current position.
 * - When pressed, sends/logs current live location (high accuracy).
 * - Has Framer Motion animations + subtle vibration on supported devices.
 */

export default function PanicPage() {
  fixLeafletIcons();
  const { position, error, watching } = useLiveLocation();

  const handlePanic = () => {
    if (!position) {
      alert("Still fetching your live location. Please allow location permissions.");
      return;
    }

    const payload = {
      lat: position.lat,
      lng: position.lng,
      accuracy: position.accuracy,
      triggeredAt: new Date().toISOString(),
    };

    // Current behavior: log to console (preserve behavior).
    // Replace with fetch/axios to send to your backend endpoint if needed.
    console.log("🚨 PANIC pressed — live location:", payload);

    // subtle mobile vibration feedback
    if (navigator.vibrate) navigator.vibrate([120, 40, 100]);

    alert("Panic triggered. Live location logged to console.");
  };

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="w-full max-w-xl bg-gradient-to-br from-white to-slate-50 rounded-2xl p-6 shadow-xl border">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-semibold">Emergency Panic</h2>
            <p className="text-sm text-slate-500">Press the button below to send your live location to responders.</p>
          </div>
          <div className="text-xs text-slate-400 text-right">
            <div>Watching: <span className="font-medium text-slate-700">{watching ? "active" : "idle"}</span></div>
            {position && <div className="mt-1 text-xs">{position.lat.toFixed(5)}, {position.lng.toFixed(5)}</div>}
          </div>
        </div>

        <div className="flex flex-col items-center py-6">
          <motion.button
            onClick={handlePanic}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: "spring", stiffness: 280, damping: 22 }}
            className="relative w-44 h-44 rounded-full bg-gradient-to-br from-red-500 to-rose-600 text-white text-2xl font-extrabold flex items-center justify-center shadow-2xl"
          >
            <span style={{ position: "absolute", inset: 0, borderRadius: "9999px", boxShadow: "0 20px 40px rgba(239,68,68,0.18)" }} />
            🚨 PANIC
          </motion.button>

          <p className="mt-4 text-sm text-slate-600">Press only in real emergencies</p>
        </div>
      </div>

      {error && <div className="text-sm text-red-600">{error}</div>}
    </div>
  );
}
