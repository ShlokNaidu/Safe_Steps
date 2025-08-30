import express from 'express';
import http from 'http';
import WebSocket, { WebSocketServer } from "ws";
import cors from 'cors';
import morgan from 'morgan';
import bodyParser from 'body-parser';
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config(); // load .env file

// ------------------ MongoDB ------------------
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/safeher";

mongoose.connect(MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch(err => console.error("❌ MongoDB error:", err));

// Define Incident schema
const incidentSchema = new mongoose.Schema({
  name: { type: String, default: "Anon" },
  description: { type: String, required: true },
  lat: { type: Number, required: true },
  lng: { type: Number, required: true },
  ts: { type: Date, default: Date.now },
  severity: { type: String, default: "medium" },
  type: { type: String, default: "other" },
  verifications: { type: Number, default: 0 },
  resolved: { type: Boolean, default: false }
});

const Incident = mongoose.model("Incident", incidentSchema);

// ------------------ Express Setup ------------------
const app = express();
app.use(cors());
app.use(morgan('dev'));
app.use(bodyParser.json());

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// ------------------ Utility Functions ------------------
function broadcast(msg) {
  const s = JSON.stringify(msg);
  wss.clients.forEach(c => {
    if (c.readyState === WebSocket.OPEN) c.send(s);
  });
}

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371e3;
  const toRad = v => v * Math.PI / 180;
  const φ1 = toRad(lat1), φ2 = toRad(lat2);
  const dφ = toRad(lat2 - lat1), dλ = toRad(lon2 - lon1);
  const a = Math.sin(dφ / 2) ** 2 +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(dλ / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

async function computeZones(radius = 250) {
  const incidents = await Incident.find();
  const zones = [];
  const used = new Set();

  for (let i = 0; i < incidents.length; i++) {
    if (used.has(i)) continue;
    const base = incidents[i];
    const cluster = [base];
    used.add(i);

    for (let j = i + 1; j < incidents.length; j++) {
      if (used.has(j)) continue;
      const d = haversine(base.lat, base.lng, incidents[j].lat, incidents[j].lng);
      if (d <= radius) {
        cluster.push(incidents[j]);
        used.add(j);
      }
    }

    if (cluster.length >= 3) {
      const avgLat = cluster.reduce((s, it) => s + it.lat, 0) / cluster.length;
      const avgLng = cluster.reduce((s, it) => s + it.lng, 0) / cluster.length;
      zones.push({ lat: avgLat, lng: avgLng, count: cluster.length, ids: cluster.map(c => c._id) });
    }
  }
  return zones;
}

// ------------------ API Routes ------------------
app.get('/api/incidents', async (req, res) => {
  try {
    const incidents = await Incident.find();
    res.json({ success: true, data: incidents });
  } catch (err) {
    console.error("GET /api/incidents error:", err);
    res.status(500).json({ success: false, message: "Failed to fetch incidents" });
  }
});

app.post('/api/incidents', async (req, res) => {
  try {
    const { name, description, lat, lng, severity, type, ts } = req.body;
    if (typeof lat !== 'number' || typeof lng !== 'number') return res.status(400).json({ success: false, message: 'lat/lng required' });
    const tsVal = ts ? new Date(ts) : undefined;
    const it = new Incident({ name, description, lat, lng, severity, type, ...(tsVal ? { ts: tsVal } : {}) });
    await it.save();
    broadcast({ type: 'new-incident', data: it });
    broadcast({ type: 'danger-zones', data: await computeZones(250) });
    res.json({ success: true, data: it });
  } catch (err) {
    console.error("POST /api/incidents error:", err);
    res.status(500).json({ success: false, message: "Failed to save incident" });
  }
});

app.delete('/api/incidents/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const deleted = await Incident.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Incident not found' });
    broadcast({ type: 'delete-incident', data: id });
    broadcast({ type: 'danger-zones', data: await computeZones(250) });
    res.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/incidents/:id error:", err);
    res.status(500).json({ success: false, message: 'Failed to delete incident' });
  }
});

app.post('/api/verify', async (req, res) => {
  try {
    const { id } = req.body;
    const it = await Incident.findById(id);
    if (!it) return res.status(404).json({ success: false });
    it.verifications += 1;
    await it.save();
    broadcast({ type: 'verify', data: { id: it._id, verifications: it.verifications } });
    res.json({ success: true, data: it });
  } catch (err) {
    console.error("POST /api/verify error:", err);
    res.status(500).json({ success: false, message: "Failed to verify incident" });
  }
});

app.get('/api/danger-zones', async (req, res) => {
  try {
    const zones = await computeZones(250);
    res.json({ success: true, data: zones });
  } catch (err) {
    console.error("GET /api/danger-zones error:", err);
    res.status(500).json({ success: false, message: "Failed to compute danger zones" });
  }
});

// ------------------ WebSockets ------------------
wss.on('connection', async ws => {
  console.log('ws conn');
  try {
    const incidents = await Incident.find();
    const zones = await computeZones(250);
    ws.send(JSON.stringify({ type: 'init', data: { incidents, zones } }));
  } catch (err) {
    console.error("WS init error:", err);
    ws.send(JSON.stringify({ type: 'error', message: 'Failed to load initial data' }));
  }
  ws.on('message', () => {});
});

// ------------------ MongoDB Change Stream ------------------
mongoose.connection.once("open", () => {
  console.log("⏱ Watching Incident collection for changes...");
  const changeStream = Incident.watch([], { fullDocument: "updateLookup" });

  changeStream.on("change", async (change) => {
    if (change.operationType === "delete") {
      const deletedId = change.documentKey._id;
      broadcast({ type: "delete-incident", data: deletedId });
      broadcast({ type: 'danger-zones', data: await computeZones(250) });
    }
    if (change.operationType === "update") {
      const updated = change.fullDocument;
      broadcast({ type: "verify", data: { id: updated._id, verifications: updated.verifications } });
      if (updated.resolved) {
        broadcast({ type: "delete-incident", data: updated._id });
        broadcast({ type: 'danger-zones', data: await computeZones(250) });
      }
    }
    if (change.operationType === "insert") {
      const newIncident = change.fullDocument;
      broadcast({ type: "new-incident", data: newIncident });
      broadcast({ type: 'danger-zones', data: await computeZones(250) });
    }
  });

  changeStream.on("error", err => console.error("ChangeStream error:", err));
});

// ------------------ Start Server ------------------
server.listen(PORT, () => console.log('🚀 Server listening on', PORT));
