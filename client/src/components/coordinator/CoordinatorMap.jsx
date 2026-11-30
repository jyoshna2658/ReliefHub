import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import { MapPin, ShieldAlert, Layers } from 'lucide-react';

// Status colors
const STATUS_COLORS = {
  REPORTED: '#DC2626',   // Red
  VERIFIED: '#F59E0B',   // Amber
  ASSIGNED: '#2563EB',   // Blue
  IN_PROGRESS: '#9333EA',// Purple
  RESOLVED: '#059669',   // Green
  REJECTED: '#64748B',   // Gray
  MERGED: '#475569'      // Slate
};

function createStatusIcon(status, score) {
  const color = STATUS_COLORS[status] || '#64748B';
  const isHighUrgency = score >= 50;
  
  return L.divIcon({
    className: 'custom-status-marker',
    html: `
      <div style="
        background-color: ${color};
        width: 28px;
        height: 28px;
        border-radius: 50%;
        border: 2px solid white;
        box-shadow: 0 4px 10px rgba(0,0,0,0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 11px;
        font-weight: 800;
        ${isHighUrgency ? 'animation: pulse 1.5s infinite;' : ''}
      ">
        ${score > 0 ? Math.round(score) : '!'}
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -16]
  });
}

function createResourceIcon(type) {
  const symbols = {
    BOAT: '🚤',
    AMBULANCE: '🚑',
    SHELTER: '🏠',
    FOOD_STOCK: '🍲',
    VOLUNTEER_TEAM: '👥'
  };
  return L.divIcon({
    className: 'custom-res-marker',
    html: `
      <div style="
        background-color: #0F172A;
        width: 26px;
        height: 26px;
        border-radius: 6px;
        border: 2px solid #38BDF8;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 13px;
        box-shadow: 0 2px 6px rgba(0,0,0,0.4);
      ">
        ${symbols[type] || '📦'}
      </div>
    `,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -14]
  });
}

export default function CoordinatorMap({
  requests = [],
  resources = [],
  zones = [],
  selectedRequestId,
  onRequestSelect
}) {
  const [showZones, setShowZones] = useState(true);
  const [showResources, setShowResources] = useState(true);

  const defaultCenter = [12.9759, 80.2212]; // Velachery, Chennai center

  return (
    <div className="relative w-full h-full min-h-[420px] rounded-2xl overflow-hidden border border-slate-800 shadow-xl bg-slate-950">
      {/* Map Filter Overlays */}
      <div className="absolute top-3 right-3 z-[1000] flex items-center gap-1.5 bg-slate-900/90 backdrop-blur-md border border-slate-700 px-3 py-1.5 rounded-xl text-xs font-semibold shadow-lg text-slate-200">
        <label className="flex items-center gap-1.5 cursor-pointer hover:text-white">
          <input
            type="checkbox"
            checked={showZones}
            onChange={(e) => setShowZones(e.target.checked)}
            className="rounded text-red-600 focus:ring-0"
          />
          <span>Flood Zones</span>
        </label>
        <span className="text-slate-600">|</span>
        <label className="flex items-center gap-1.5 cursor-pointer hover:text-white">
          <input
            type="checkbox"
            checked={showResources}
            onChange={(e) => setShowResources(e.target.checked)}
            className="rounded text-blue-600 focus:ring-0"
          />
          <span>Resources</span>
        </label>
      </div>

      {/* Map Legend */}
      <div className="absolute bottom-3 left-3 z-[1000] hidden sm:flex items-center gap-2 bg-slate-900/95 backdrop-blur-md border border-slate-800 px-3 py-1.5 rounded-xl text-[11px] font-bold text-slate-300 shadow-xl">
        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-red-600" /> Reported</span>
        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Verified</span>
        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Assigned</span>
        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-purple-600" /> In Progress</span>
        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Resolved</span>
      </div>

      <MapContainer
        center={defaultCenter}
        zoom={12}
        scrollWheelZoom={true}
        className="w-full h-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* 1. Chennai Flood-Risk Zones */}
        {showZones && zones.map((z) => {
          const isHigh = z.riskLevel === 'HIGH';
          return (
            <Circle
              key={z.id}
              center={[z.centerLat, z.centerLng]}
              radius={z.radiusKm * 1000}
              pathOptions={{
                color: isHigh ? '#EF4444' : '#F59E0B',
                fillColor: isHigh ? '#DC2626' : '#F59E0B',
                fillOpacity: 0.14,
                weight: 2,
                dashArray: '4, 6'
              }}
            >
              <Popup>
                <div className="text-xs">
                  <strong className="text-sm font-bold block text-red-600">{z.name} Flood Zone</strong>
                  <span className="font-semibold text-slate-700">Risk Level: {z.riskLevel}</span>
                  <p className="mt-1 text-slate-600">{z.description}</p>
                </div>
              </Popup>
            </Circle>
          );
        })}

        {/* 2. Resources */}
        {showResources && resources.map((r) => (
          <Marker
            key={r.id}
            position={[r.lat, r.lng]}
            icon={createResourceIcon(r.type)}
          >
            <Popup>
              <div className="text-xs">
                <strong className="block text-slate-900 font-bold">{r.name}</strong>
                <span className="text-slate-600">{r.ownerOrg}</span>
                <div className="mt-1 font-semibold text-slate-800">
                  Status: <span className="text-emerald-600 font-bold">{r.status}</span>
                </div>
                <div className="text-slate-600">Available: {r.quantity} / {r.capacity}</div>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* 3. Emergency Requests */}
        {requests.map((req) => {
          const isSelected = selectedRequestId === req.id;
          const icon = createStatusIcon(req.status, req.priorityScore);

          return (
            <Marker
              key={req.id}
              position={[req.lat, req.lng]}
              icon={icon}
              eventHandlers={{
                click: () => onRequestSelect(req)
              }}
            >
              <Popup>
                <div className="text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="font-mono text-red-600">{req.trackingId}</strong>
                    <span className="px-1.5 py-0.2 rounded font-bold text-[10px] bg-slate-100">
                      Score: {req.priorityScore}
                    </span>
                  </div>
                  <div className="text-slate-700 font-semibold">{req.address}</div>
                  <div className="text-slate-600">
                    Needs: {(Array.isArray(req.needs) ? req.needs : []).join(', ')}
                  </div>
                  <div className="text-slate-600">
                    People: {req.peopleCount}
                  </div>
                  <div className="mt-1">
                    <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold text-white uppercase ${
                      req.status === 'REPORTED' ? 'bg-red-600' :
                      req.status === 'VERIFIED' ? 'bg-amber-600' :
                      req.status === 'ASSIGNED' ? 'bg-blue-600' :
                      req.status === 'IN_PROGRESS' ? 'bg-purple-600' : 'bg-emerald-600'
                    }`}>
                      {req.status}
                    </span>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
