import express from "express";
import Officer from "../models/Officer.js";

const router = express.Router();

// Get all officers
router.get("/", async (req, res) => {
  const officers = await Officer.find();
  res.json(officers);
});

// Add officer
router.post("/", async (req, res) => {
  try {
    const newOfficer = new Officer(req.body);
    await newOfficer.save();
    res.status(201).json(newOfficer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
