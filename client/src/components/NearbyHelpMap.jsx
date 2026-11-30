import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { useLanguage } from '../context/LanguageContext';
import { apiRequest } from '../api/client';
import { Home, Utensils, HeartPulse, LifeBuoy, MapPin, Loader2 } from 'lucide-react';

// Custom Map Marker Helper
function createMarkerIcon(color, symbol) {
  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div style="
        background-color: ${color};
        width: 32px;
        height: 32px;
        border-radius: 50%;
        border: 2px solid white;
        box-shadow: 0 4px 10px rgba(0,0,0,0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 16px;
      ">
        ${symbol}
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -18]
  });
}

const icons = {
  SHELTER: createMarkerIcon('#059669', '🏠'),
  FOOD_STOCK: createMarkerIcon('#D97706', '🍲'),
  AMBULANCE: createMarkerIcon('#DC2626', '🚑'),
  BOAT: createMarkerIcon('#2563EB', '🚤'),
  VOLUNTEER_TEAM: createMarkerIcon('#7C3AED', '👥')
};

export default function NearbyHelpMap({ userCoords }) {
  const { t } = useLanguage();
  const [helpPoints, setHelpPoints] = useState([]);
  const [loading, setLoading] = useState(true);

  const defaultCenter = [userCoords?.lat || 12.9759, userCoords?.lng || 80.2212];

  useEffect(() => {
    async function fetchPoints() {
      try {
        const res = await apiRequest('/api/alerts/nearby-help');
        setHelpPoints(res.helpPoints || []);
      } catch (err) {
        console.warn('[NearbyHelp] Failed to fetch help points:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchPoints();
  }, []);

  return (
    <div className="w-full bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-emerald-400" />
          <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            {t('nearbyHelpTitle')}
          </h4>
        </div>
        <span className="text-[11px] text-slate-400 font-semibold">
          {helpPoints.length} Active Centers
        </span>
      </div>

      <div className="w-full h-64 sm:h-80 rounded-xl overflow-hidden border border-slate-700/80 relative">
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/80 z-20">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
          </div>
        ) : null}

        <MapContainer
          center={defaultCenter}
          zoom={12}
          scrollWheelZoom={false}
          className="w-full h-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* User Location Marker */}
          {userCoords && (
            <Marker
              position={[userCoords.lat, userCoords.lng]}
              icon={createMarkerIcon('#DC2626', '📍')}
            >
              <Popup>
                <div className="text-xs">
                  <strong className="text-red-600 block">Your Emergency Location</strong>
                  <span>Lat: {userCoords.lat.toFixed(4)}, Lng: {userCoords.lng.toFixed(4)}</span>
                </div>
              </Popup>
            </Marker>
          )}

          {/* Relief Centers Markers */}
          {helpPoints.map((pt) => {
            const icon = icons[pt.type] || icons.SHELTER;
            return (
              <Marker key={pt.id} position={[pt.lat, pt.lng]} icon={icon}>
                <Popup>
                  <div className="text-xs p-1">
                    <span className="font-bold text-slate-900 block text-sm">{pt.name}</span>
                    <span className="text-slate-600 block mt-0.5">{pt.ownerOrg}</span>
                    <div className="mt-2 text-slate-700 font-semibold">
                      Type: <span className="uppercase text-slate-900">{pt.type.replace('_', ' ')}</span>
                    </div>
                    <div className="text-slate-700">
                      Available Stock / Capacity: <strong className="text-emerald-700">{pt.quantity}</strong> / {pt.capacity}
                    </div>
                    {pt.contactPhone && (
                      <div className="mt-2">
                        <a
                          href={`tel:${pt.contactPhone}`}
                          className="inline-block bg-slate-900 text-white px-2 py-1 rounded text-[11px] font-bold"
                        >
                          Call: {pt.contactPhone}
                        </a>
                      </div>
                    )}
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
}
