import mongoose from "mongoose";

const officerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  rank: { type: String, required: true },
  onDuty: { type: Boolean, default: true }
});

export default mongoose.model("Officer", officerSchema);
