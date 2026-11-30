import React, { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { apiRequest } from '../api/client';
import { AlertTriangle, CloudRain, Wind, Droplets, Info } from 'lucide-react';

export default function AlertsFeed() {
  const { t } = useLanguage();
  const [alerts, setAlerts] = useState([]);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [alertRes, weatherRes] = await Promise.all([
          apiRequest('/api/alerts'),
          apiRequest('/api/alerts/weather')
        ]);
        setAlerts(alertRes.alerts || []);
        setWeather(weatherRes.weather || null);
      } catch (err) {
        console.warn('[AlertsFeed] Failed to load alerts/weather:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  return (
    <div className="w-full space-y-3">
      {/* Weather Advisory Card */}
      {weather && (
        <div className="bg-gradient-to-r from-slate-900 to-blue-950/80 border border-blue-900/60 rounded-2xl p-4 shadow-xl">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <CloudRain className="w-5 h-5 text-blue-400" />
              <span className="text-xs font-bold text-blue-300 uppercase tracking-wider">
                {t('weatherAlertTitle')}
              </span>
            </div>
            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-red-950 text-red-400 border border-red-800">
              {weather.severity.replace('_', ' ')}
            </span>
          </div>

          <div className="text-sm font-bold text-white mb-1">
            {weather.condition} - {weather.location}
          </div>
          <p className="text-xs text-slate-300 leading-relaxed mb-3">
            {weather.forecastSummary}
          </p>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center gap-2 bg-slate-900/60 px-2.5 py-1.5 rounded-lg border border-slate-800">
              <Droplets className="w-3.5 h-3.5 text-blue-400" />
              <span className="text-slate-300">Rainfall: <strong>{weather.rainfallRateMmPerHour} mm/hr</strong></span>
            </div>
            <div className="flex items-center gap-2 bg-slate-900/60 px-2.5 py-1.5 rounded-lg border border-slate-800">
              <Wind className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-slate-300">Winds: <strong>{weather.windSpeedKmh} km/h</strong></span>
            </div>
          </div>
        </div>
      )}

      {/* Flood & Disaster Alerts List */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl">
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className="w-4 h-4 text-amber-400" />
          <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            {t('alertsTitle')}
          </h4>
        </div>

        <div className="space-y-2.5">
          {alerts.map((alert) => {
            const isCritical = alert.severity === 'CRITICAL';
            return (
              <div
                key={alert.id}
                className={`p-3 rounded-xl border transition ${
                  isCritical
                    ? 'bg-red-950/40 border-red-900/80 text-red-200'
                    : 'bg-slate-800/60 border-slate-700/80 text-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-bold text-xs sm:text-sm text-white mb-1">
                    {alert.title}
                  </div>
                  {alert.zone && (
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 whitespace-nowrap">
                      {alert.zone.name}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {alert.message}
                </p>
                <div className="mt-2 text-[10px] text-slate-400">
                  Broadcasted via: {alert.sentVia.replace('_', ' ')}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
