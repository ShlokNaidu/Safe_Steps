import Layout from './Layout.jsx';
import React, { useEffect, useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import MapPage from './pages/MapPage.jsx';
import ReportPage from './pages/ReportPage.jsx';
import PanicPage from './pages/PanicPage.jsx';
import Insights from './pages/Insights.jsx';
import Mentor from './pages/Mentor.jsx';
import { IncidentProvider } from "./context/IncidentContext";

export default function App() {
  const [incidents, setIncidents] = useState([]);
  const [zones, setZones] = useState([]);

  useEffect(() => {
    let ws;

    const connectWS = () => {
      ws = new WebSocket('ws://localhost:5000');

      ws.onopen = () => console.log('WebSocket connected');
      ws.onmessage = (msg) => {
        const parsed = JSON.parse(msg.data);
        const { type, data } = parsed;

        switch (type) {
          case 'init':
            setIncidents(data.incidents || []);
            setZones(data.zones || []);
            break;

          case 'new-incident':
            setIncidents(prev => {
              const exists = prev.some(i => i._id === data._id);
              if (exists) return prev;
              return [data, ...prev];
            });
            break;

          case 'delete-incident':
            setIncidents(prev => prev.filter(i => i._id !== data));
            break;

          case 'verify':
            setIncidents(prev => prev.map(i => i._id === data.id ? { ...i, verifications: data.verifications } : i));
            break;

          case 'danger-zones':
            setZones(data || []);
            break;

          case 'panic':
            console.log('Panic alert received:', data);
            break;

          default:
            break;
        }
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected. Reconnecting in 2s...');
        setTimeout(connectWS, 2000);
      };

      ws.onerror = (err) => console.error('WebSocket error:', err);
    };

    connectWS();

    return () => ws && ws.close();
  }, []);

  // This function sends DELETE request to backend
  const resolveIncident = async (id) => {
    try {
      await fetch(`http://localhost:5000/api/incidents/${id}`, { method: 'DELETE' });
      // Do NOT manually remove from state — WebSocket handles it
    } catch (err) {
      console.error('Failed to delete incident:', err);
    }
  };

  return (
    <IncidentProvider value={{ incidents, setIncidents, zones, setZones, resolveIncident }}>
      <Layout>
        <div className="flex flex-col overflow-hidden">
          <main className="flex-1 p-4">
            <Routes>
              <Route path="/map" element={<MapPage />} />
              <Route path="/report" element={<ReportPage />} />
              <Route path="/" element={<PanicPage />} />
              <Route path="/insights" element={<Insights />} />
              <Route path="/mentor" element={<Mentor />} />
            </Routes>
          </main>
        </div>
      </Layout>
    </IncidentProvider>
  );
}
