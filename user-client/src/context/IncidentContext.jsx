// client/src/context/IncidentContext.jsx
import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import api from "../api";

const IncidentContext = createContext();
export const useIncidents = () => useContext(IncidentContext);

// WebSocket helper
export const createWS = () => {
  const wsProtocol = window.location.protocol === "https:" ? "wss" : "ws";
  const wsPort = 5000; // your backend WS port
  const wsHost = `${wsProtocol}://${window.location.hostname}:${wsPort}`;
  return new WebSocket(wsHost);
};

export const IncidentProvider = ({ children }) => {
  const [incidents, setIncidents] = useState([]);
  const [zones, setZones] = useState([]);
  const wsRef = useRef(null);

  useEffect(() => {
    let mounted = true;

    // 1️⃣ Initial fetch of incidents
    api
      .get("/incidents")
      .then((res) => {
        if (!mounted) return;
        if (res.data && res.data.success) setIncidents(res.data.data || []);
        else if (Array.isArray(res.data)) setIncidents(res.data);
      })
      .catch((err) => console.error("Failed to fetch incidents:", err));

    // 2️⃣ WebSocket connection
    try {
      const ws = createWS();
      wsRef.current = ws;

      ws.addEventListener("open", () => console.log("🚀 WebSocket connected"));

      ws.addEventListener("message", (ev) => {
        try {
          const msg = JSON.parse(ev.data);

          if (msg.type === "init" && msg.data) {
            const serverIncidents = msg.data.incidents || [];
            const serverZones = msg.data.zones || [];

            setIncidents((prev) => {
              // Separate temp reports
              const temps = prev.filter((p) => String(p._id || p.id).startsWith("temp-"));
              const persisted = prev.filter((p) => !String(p._id || p.id).startsWith("temp-"));

              // Start with server incidents
              const merged = [...serverIncidents];

              // Add persisted items not in server
              const serverIds = new Set(serverIncidents.map((s) => String(s._id || s.id)));
              for (const p of persisted) if (!serverIds.has(String(p._id || p.id))) merged.push(p);

              // Keep temps if not matched
              const approxEqual = (a, b) => Math.abs(Number(a) - Number(b)) < 1e-6;
              for (const t of temps) {
                const matched = serverIncidents.some((s) =>
                  approxEqual(s.lat, t.lat) && approxEqual(s.lng, t.lng)
                );
                if (!matched) merged.push(t);
              }

              // Deduplicate by _id
              const seen = new Set();
              return merged.filter((it) => {
                const id = String(it._id || it.id || JSON.stringify(it));
                if (seen.has(id)) return false;
                seen.add(id);
                return true;
              });
            });

            setZones(serverZones);
          } 
          else if (msg.type === "new-incident" && msg.data) {
            setIncidents((prev) => {
              const id = msg.data._id || msg.data.id;
              if (!id) return [...prev, msg.data];
              if (prev.some((it) => String(it._id || it.id) === String(id))) return prev;
              return [...prev, msg.data];
            });
          } 
          else if (msg.type === "danger-zones" && msg.data) {
            setZones(msg.data);
          }
        } catch (e) {
          console.error("WS message parse error", e);
        }
      });

      ws.addEventListener("close", () => console.log("⚠ WebSocket disconnected"));
      ws.addEventListener("error", (err) => console.error("WS error", err));
    } catch (e) {
      console.error("Failed to create WebSocket", e);
    }

    return () => {
      mounted = false;
      try {
        wsRef.current?.close();
      } catch (e) {}
    };
  }, []);

  return (
    <IncidentContext.Provider value={{ incidents, setIncidents, zones }}>
      {children}
    </IncidentContext.Provider>
  );
};
