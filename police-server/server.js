import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import morgan from "morgan";
import dotenv from "dotenv";
import http from "http";
import { WebSocketServer } from "ws";
import Report from "./models/Report.js";
import reportRoutes from "./routes/reportRoutes.js";

dotenv.config();
const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

// HTTP + WebSocket server
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// Make WebSocket available in routes
app.use((req, res, next) => {
  req.io = {
    emit: (event, data) => {
      wss.clients.forEach((client) => {
        if (client.readyState === 1) {
          client.send(JSON.stringify({ event, data }));
        }
      });
    },
  };
  next();
});

// Routes (after req.io middleware)
app.use("/api/reports", reportRoutes);

// Connect MongoDB
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ Connected to MongoDB"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

// WebSocket logs
wss.on("connection", (ws) => {
  console.log("👮 Police dashboard connected");
  ws.on("close", () => console.log("🔌 Police dashboard disconnected"));
  ws.on("error", (err) => console.error("WebSocket error:", err));
});

// Watch MongoDB for changes
mongoose.connection.once("open", () => {
  console.log("⏱ Watching MongoDB for report changes...");

  const changeStream = Report.watch([], { fullDocument: "updateLookup" });

  changeStream.on("change", (change) => {
    console.log("MongoDB Change Detected:", change);

    if (change.operationType === "insert") {
      const newReport = change.fullDocument;
      wss.clients.forEach((client) => {
        if (client.readyState === 1) {
          client.send(JSON.stringify({ event: "newReport", data: newReport }));
        }
      });
    }

    if (change.operationType === "delete") {
      const deletedId = change.documentKey._id.toString(); // convert to string
      wss.clients.forEach((client) => {
        if (client.readyState === 1) {
          client.send(JSON.stringify({ event: "resolveReport", data: deletedId }));
        }
      });
    }
  });

  changeStream.on("error", (err) => console.error("ChangeStream error:", err));
});

// Start server
const PORT = process.env.PORT || 5001;
server.listen(PORT, () =>
  console.log(`🚓 Police Dashboard running on port ${PORT}`)
);
