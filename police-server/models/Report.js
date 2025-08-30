import mongoose from "mongoose";

const reportSchema = new mongoose.Schema({
  name: { type: String, default: "Anon" },
  description: String,
  lat: Number,
  lng: Number,
  ts: { type: Date, default: Date.now },
  severity: { type: String, default: "medium" },
  type: { type: String, default: "other" },
  verifications: { type: Number, default: 0 },
  resolved: { type: Boolean, default: false }, // Important for filtering
});

export default mongoose.model("Report", reportSchema, "incidents");
