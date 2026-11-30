import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useOffline } from '../context/OfflineContext';
import { apiRequest } from '../api/client';
import { ShieldAlert, MapPin, Loader2, CheckCircle2 } from 'lucide-react';

export default function SOSButton({ onSosSuccess }) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { isOnline, queueOfflineRequest } = useOffline();
  const [loading, setLoading] = useState(false);
  const [gpsStatus, setGpsStatus] = useState(null); // { lat, lng }

  const handleInstantSos = async () => {
    if (loading) return;
    setLoading(true);

    const clientUuid = `sos_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const originalCreatedAt = new Date().toISOString();

    // Default fallback coordinates: Velachery, Chennai (12.9759, 80.2212)
    let coordinates = { lat: 12.9759, lng: 80.2212 };

    if ('geolocation' in navigator) {
      try {
        const position = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 5000,
            maximumAge: 10000
          });
        });
        coordinates = {
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6))
        };
      } catch (geoErr) {
        console.warn('[Geolocation] Browser GPS timeout/denied, using default Chennai disaster center:', geoErr.message);
      }
    }

    setGpsStatus(coordinates);

    const initialPayload = {
      uuid: clientUuid,
      lat: coordinates.lat,
      lng: coordinates.lng,
      address: `GPS Location (${coordinates.lat.toFixed(4)}, ${coordinates.lng.toFixed(4)}) - Chennai Disaster Zone`,
      needs: ['RESCUE', 'FOOD'], // Default emergency assumption for 1-tap SOS
      peopleCount: 1,
      source: 'APP',
      originalCreatedAt,
      phone: user?.phone || null,
      contactName: user?.name || 'Citizen SOS'
    };

    try {
      let createdRequest = null;
      let trackingId = null;

      if (isOnline) {
        try {
          const res = await apiRequest('/api/requests', {
            method: 'POST',
            body: initialPayload
          });
          createdRequest = res.request;
          trackingId = res.trackingId;
        } catch (apiErr) {
          if (apiErr.isOffline) {
            await queueOfflineRequest(initialPayload);
            trackingId = `OFFLINE-${clientUuid.slice(-6).toUpperCase()}`;
            createdRequest = { ...initialPayload, trackingId, status: 'REPORTED' };
          } else {
            throw apiErr;
          }
        }
      } else {
        // Offline mode: queue in IndexedDB immediately
        await queueOfflineRequest(initialPayload);
        trackingId = `OFFLINE-${clientUuid.slice(-6).toUpperCase()}`;
        createdRequest = { ...initialPayload, trackingId, status: 'REPORTED' };
      }

      onSosSuccess({
        request: createdRequest,
        trackingId: trackingId || createdRequest?.trackingId,
        uuid: clientUuid,
        coordinates
      });
    } catch (err) {
      console.error('[SOS Error]', err);
      alert('Failed to send SOS: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center py-6 px-4">
      {/* Big Red SOS Button */}
      <button
        onClick={handleInstantSos}
        disabled={loading}
        className="relative group w-56 h-56 sm:w-64 sm:h-64 rounded-full bg-gradient-to-b from-red-600 to-red-800 text-white shadow-2xl shadow-red-700/60 active:scale-95 transition-all duration-150 flex flex-col items-center justify-center p-4 border-4 border-red-500/80 animate-sos-pulse hover:border-red-400 focus:outline-none"
        aria-label="Emergency SOS"
      >
        <div className="absolute inset-2 rounded-full border-2 border-red-400/40 pointer-events-none" />
        
        {loading ? (
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="w-16 h-16 animate-spin text-white" />
            <span className="text-xs font-bold tracking-wider uppercase text-red-100">
              {t('sending')}
            </span>
          </div>
        ) : (
          <>
            <ShieldAlert className="w-16 h-16 sm:w-20 sm:h-20 text-white mb-1 drop-shadow-md" />
            <span className="text-3xl sm:text-4xl font-black tracking-widest uppercase drop-shadow-lg">
              {t('sosButton')}
            </span>
            <span className="text-[11px] sm:text-xs text-red-100 font-semibold text-center mt-1 px-4 leading-tight opacity-90">
              {t('sosSubtitle')}
            </span>
          </>
        )}
      </button>

      {/* GPS Location status display */}
      <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-400 bg-slate-800/80 border border-slate-700 px-3 py-1.5 rounded-full">
        <MapPin className="w-3.5 h-3.5 text-red-400" />
        {gpsStatus ? (
          <span className="text-emerald-400 font-medium">
            {t('locationAcquired')}: {gpsStatus.lat.toFixed(4)}, {gpsStatus.lng.toFixed(4)}
          </span>
        ) : (
          <span>{t('locationManual')}</span>
        )}
      </div>
    </div>
  );
}
