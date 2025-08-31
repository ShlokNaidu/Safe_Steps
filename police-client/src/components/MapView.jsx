import React, { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// Fix default icon for officer location (small blue marker)
const policeIcon = new L.Icon({
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
  iconSize: [20, 32], // smaller
  iconAnchor: [10, 32],
  popupAnchor: [0, -32],
  shadowSize: [25, 41],
  shadowAnchor: [10, 41],
});

// Red icon for reports
const redIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
  iconSize: [30, 46],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// Auto-zoom component
function AutoZoom({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.setView(position, 13);
  }, [position, map]);
  return null;
}

function MapView({ reports }) {
  const [userLocation, setUserLocation] = useState(null);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setUserLocation([pos.coords.latitude, pos.coords.longitude]),
        () => setUserLocation([20.5937, 78.9629]) // fallback: India
      );
    } else {
      setUserLocation([20.5937, 78.9629]);
    }
  }, []);

  if (!userLocation) return <div>Loading map...</div>;

  return (
    <MapContainer
      center={userLocation}
      zoom={13}
      className="h-full w-full min-h-[200px] rounded-xl shadow-lg"
    >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <AutoZoom position={userLocation} />

      {/* Report markers in red */}
      {reports.map((report) => (
        <Marker key={report._id} position={[report.lat, report.lng]} icon={redIcon}>
          <Popup>
            <b>{report.name}</b>
            <br />
            {report.description}
          </Popup>
        </Marker>
      ))}

      {/* Officer location marker */}
      <Marker position={userLocation} icon={policeIcon}>
        <Popup>Your location</Popup>
      </Marker>
    </MapContainer>
  );
}

export default MapView;
