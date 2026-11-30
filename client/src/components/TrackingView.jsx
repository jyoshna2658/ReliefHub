import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { apiRequest } from '../api/client';
import { io } from 'socket.io-client';
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  Truck,
  ShieldCheck,
  Copy,
  Check,
  MapPin,
  PhoneCall,
  Loader2,
  RefreshCw
} from 'lucide-react';

export default function TrackingView({ trackingId, onBack, onMarkedSafe }) {
  const { t } = useLanguage();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  const fetchTracking = async () => {
    try {
      setLoading(true);
      const res = await apiRequest(`/api/requests/track/${trackingId}`);
      setRequest(res.request);
      setErrorMsg(null);
    } catch (err) {
      console.error('[Tracking Fetch Error]', err);
      setErrorMsg(err.message || 'Unable to load tracking details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTracking();

    // Connect to Socket.IO for real-time tracking updates
    const socket = io(import.meta.env.VITE_API_PROXY || window.location.origin);
    socket.emit('join_tracking', trackingId);

    socket.on('request_updated', (updated) => {
      if (updated.trackingId === trackingId) {
        setRequest((prev) => ({
          ...prev,
          ...updated,
          needs: Array.isArray(updated.needs) ? updated.needs : JSON.parse(updated.needs || '[]')
        }));
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [trackingId]);

  const copyTrackingId = () => {
    navigator.clipboard.writeText(trackingId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleMarkSafe = async () => {
    if (!window.confirm(t('markSafeConfirm'))) return;
    setActionLoading(true);
    try {
      const res = await apiRequest(`/api/requests/track/${trackingId}/safe`, {
        method: 'POST',
        body: { reason: 'Citizen confirmed safe' }
      });
      setRequest(res.request);
      if (onMarkedSafe) onMarkedSafe(res.request);
    } catch (err) {
      alert('Error updating status: ' + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const stages = [
    { key: 'REPORTED', label: t('statusReported'), desc: 'Emergency logged, awaiting verification' },
    { key: 'VERIFIED', label: t('statusVerified'), desc: 'Disaster coordinator verified urgency' },
    { key: 'ASSIGNED', label: t('statusAssigned'), desc: 'Relief squad / vehicle dispatched' },
    { key: 'IN_PROGRESS', label: t('statusInProgress'), desc: 'Rescue team actively on scene' },
    { key: 'RESOLVED', label: t('statusResolved'), desc: 'Citizens secured / evacuated' },
  ];

  const getStageIndex = (status) => {
    const s = String(status).toUpperCase();
    if (s === 'REJECTED') return -1;
    return stages.findIndex((st) => st.key === s);
  };

  const currentIdx = request ? getStageIndex(request.status) : 0;
  const isResolved = request?.status === 'RESOLVED';
  const assignment = request?.assignments?.[0];

  return (
    <div className="w-full max-w-xl mx-auto space-y-4 animate-fade-in">
      {/* Top Tracking Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              {t('trackingIdLabel')}
            </span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-2xl font-black text-red-400 font-mono tracking-wider">
                {trackingId}
              </span>
              <button
                onClick={copyTrackingId}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                title="Copy Tracking ID"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            onClick={fetchTracking}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
            title="Refresh Status"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Priority & Location Badge */}
        {request && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 text-slate-300">
              <MapPin className="w-3.5 h-3.5 text-red-400" />
              <span>{request.address || 'Chennai Area'}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full font-bold bg-red-950 text-red-400 border border-red-900">
                Priority Score: {request.priorityScore}
              </span>
              <span className="px-2 py-0.5 rounded-full font-semibold bg-slate-800 text-slate-300">
                {request.peopleCount} People
              </span>
            </div>
          </div>
        )}

        {/* ETA Banner if Assigned */}
        {assignment && assignment.etaMinutes && !isResolved && (
          <div className="mt-4 p-3 rounded-xl bg-blue-950/60 border border-blue-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-blue-900/60 text-blue-300">
                <Truck className="w-5 h-5 animate-bounce" />
              </div>
              <div>
                <span className="text-xs text-blue-300 font-semibold block">{t('etaLabel')}</span>
                <span className="text-base font-extrabold text-white">~{assignment.etaMinutes} minutes</span>
              </div>
            </div>
            {assignment.resource && (
              <div className="text-right text-xs text-slate-300">
                <div className="font-bold">{assignment.resource.name}</div>
                <div className="text-slate-400 text-[11px]">{assignment.resource.ownerOrg}</div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Status Timeline */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-5">
          {t('trackingTitle')}
        </h4>

        <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
          {stages.map((st, idx) => {
            const isCompleted = currentIdx > idx;
            const isCurrent = currentIdx === idx;
            const isPending = currentIdx < idx;

            return (
              <div key={st.key} className="relative flex items-start gap-3">
                {/* Node icon */}
                <div
                  className={`absolute -left-6 mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                    isCompleted
                      ? 'bg-emerald-600 border-emerald-400 text-white'
                      : isCurrent
                      ? 'bg-red-600 border-white text-white ring-4 ring-red-900/40 animate-pulse'
                      : 'bg-slate-800 border-slate-700 text-slate-500'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="w-3 h-3 stroke-[3]" />
                  ) : (
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  )}
                </div>

                <div className="flex-1">
                  <div
                    className={`text-sm font-bold ${
                      isCurrent ? 'text-red-400' : isCompleted ? 'text-slate-200' : 'text-slate-500'
                    }`}
                  >
                    {st.label}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">{st.desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Action Buttons: Mark Safe and Helpline */}
      <div className="space-y-3">
        {!isResolved ? (
          <button
            onClick={handleMarkSafe}
            disabled={actionLoading}
            className="w-full flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-600 active:scale-98 disabled:opacity-50 text-white font-extrabold py-3.5 px-4 rounded-xl shadow-lg shadow-emerald-950 transition"
          >
            {actionLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <ShieldCheck className="w-5 h-5" />
            )}
            <span>{t('markSafeButton')}</span>
          </button>
        ) : (
          <div className="bg-emerald-950/60 border border-emerald-800 text-emerald-300 p-4 rounded-xl text-center font-bold flex items-center justify-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            <span>You have marked yourself safe. Relief team has been notified.</span>
          </div>
        )}

        <div className="flex items-center gap-2">
          <a
            href="tel:112"
            className="flex-1 flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-2.5 px-3 rounded-xl border border-slate-700 text-xs transition"
          >
            <PhoneCall className="w-4 h-4 text-emerald-400" />
            <span>{t('callHelpline')}</span>
          </a>
          <button
            onClick={onBack}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-slate-700"
          >
            New Request
          </button>
        </div>
      </div>
    </div>
  );
}
