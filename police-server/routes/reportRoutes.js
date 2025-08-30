import express from "express";
import Report from "../models/Report.js";

const router = express.Router();

// GET unresolved reports
router.get("/", async (req, res) => {
  try {
    const reports = await Report.find({ resolved: false }).sort({ ts: -1 });
    res.json(reports);
  } catch (err) {
    console.error("GET /api/reports error:", err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE: resolve a report
router.delete("/:id", async (req, res) => {
  try {
    const report = await Report.findByIdAndDelete(req.params.id);
    if (!report) return res.status(404).json({ error: "Report not found" });

    // Emit via WebSocket to all clients
    req.io.emit("resolveReport", report._id.toString());

    res.json({ message: "Report deleted successfully", id: report._id.toString() });
  } catch (err) {
    console.error("DELETE /api/reports/:id error:", err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
