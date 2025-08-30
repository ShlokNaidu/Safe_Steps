# Real-Time Police Incident Management System

A full-stack application for reporting incidents and managing them from a police dashboard. Users can submit incident reports with location details, and police officers can monitor, resolve, and manage reports in real-time.  

Built with **React**, **Node.js**, **Express**, **MongoDB**, **WebSockets**, and **Leaflet**.

---

## Features

### User Side
- Submit incident reports with:
  - Name (default "Anon")
  - Description
  - Location (latitude & longitude)
  - Severity (default "medium")
  - Type (default "other")
- Automatic timestamping of reports.
- Reports stored in MongoDB for police review.
- Real-time verification tracking (number of verifications by officers or admins).

### Police Dashboard
- Real-time map showing all active reports with **red markers**.
- Displays officer's current location with a smaller **blue marker**.
- Click on markers to see report details.
- Resolve reports directly from the dashboard.
- Resolved reports are automatically removed from the database and map.
- WebSocket-based live updates for new reports and resolutions.
- Map automatically zooms to officer’s location on load.

---

## Tech Stack

- **Frontend:** React, React-Leaflet, Leaflet, TailwindCSS  
- **Backend:** Node.js, Express.js, WebSocket (ws)  
- **Database:** MongoDB Atlas  
- **Real-time updates:** WebSockets

---
