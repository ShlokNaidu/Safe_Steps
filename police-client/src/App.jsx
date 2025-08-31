import React, { useEffect, useState } from "react";
import MapView from "./components/MapView";
import ReportList from "./components/ReportList";

function App() {
  const [reports, setReports] = useState([]);
  const [userLocation, setUserLocation] = useState([20.5937, 78.9629]); // default India

  useEffect(() => {
    // Get officer location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setUserLocation([pos.coords.latitude, pos.coords.longitude]),
        () => console.warn("Location permission denied, using default"),
        { enableHighAccuracy: true }
      );
    }

    // Fetch initial reports
    const fetchReports = async () => {
      try {
        const res = await fetch("http://localhost:5001/api/reports");
        const data = await res.json();
        setReports(data);
      } catch (err) {
        console.error("Error fetching reports:", err);
      }
    };
    fetchReports();

    // WebSocket with auto-reconnect
    const connectWebSocket = () => {
      const ws = new WebSocket("ws://localhost:5001");

      ws.onopen = () => console.log("Connected to WebSocket");

      ws.onmessage = (msg) => {
        const { event, data } = JSON.parse(msg.data);

        if (event === "newReport") {
          setReports((prev) => {
            // Prevent duplicate reports
            const exists = prev.some((r) => r._id === data._id);
            if (exists) return prev;
            return [data, ...prev];
          });
        }

        if (event === "resolveReport") {
          setReports((prev) => prev.filter((r) => r._id !== data));
        }
      };

      ws.onclose = () => {
        console.log("WebSocket disconnected. Reconnecting in 2s...");
        setTimeout(connectWebSocket, 2000);
      };

      ws.onerror = (err) => console.error("WebSocket error:", err);
    };

    connectWebSocket();
  }, []);

  const resolveReport = async (id) => {
    try {
      await fetch(`http://localhost:5001/api/reports/${id}`, {
        method: "DELETE",
      });
      setReports((prev) => prev.filter((r) => r._id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-4 p-2 md:p-4 h-screen bg-gray-100">
      <div className="flex-1 h-1/2 lg:h-full min-h-[250px]">
        <MapView reports={reports} center={userLocation} zoom={13} />
      </div>
      <div className="w-full lg:w-[400px] h-1/2 lg:h-full overflow-y-auto">
        <ReportList reports={reports} resolveReport={resolveReport} />
      </div>
    </div>
  );
}

export default App;
