import React, { useState, useEffect } from 'react';
import { apiRequest } from '../../api/client';
import {
  X,
  Phone,
  User,
  MapPin,
  Clock,
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Play,
  Volume2,
  Loader2,
  AlertTriangle,
  FileText,
  Users,
  CornerDownRight,
  Send
} from 'lucide-react';

export default function RequestDetailModal({
  requestId,
  onClose,
  onStatusUpdated
}) {
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [transitionLoading, setTransitionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  // Reject modal state
  const [rejecting, setRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState('Duplicate or unverified information');

  const fetchFullRequest = async () => {
    try {
      setLoading(true);
      const res = await apiRequest(`/api/requests/${requestId}`);
      setRequest(res.request);
      setErrorMsg(null);
    } catch (err) {
      console.error('[RequestDetail Fetch Error]', err);
      setErrorMsg('Failed to load request: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (requestId) {
      fetchFullRequest();
    }
  }, [requestId]);

  const handleTransition = async (toStatus, reason = '') => {
    setTransitionLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiRequest(`/api/requests/${requestId}/transition`, {
        method: 'POST',
        body: { toStatus, reason }
      });
      setRequest(res.request);
      if (onStatusUpdated) onStatusUpdated(res.request);
      setRejecting(false);
    } catch (err) {
      setErrorMsg(err.message || 'Status transition rejected by state machine');
    } finally {
      setTransitionLoading(false);
    }
  };

  const handleAudioPlay = async () => {
    try {
      // Log privacy access for playing citizen voice note
      await apiRequest(`/api/requests/${requestId}/audit-audio`, {
        method: 'POST'
      });
    } catch (err) {
      console.warn('[Audio Audit Log Error]', err);
    }
  };

  if (!requestId) return null;

  const needs = request ? (Array.isArray(request.needs) ? request.needs : []) : [];
  const statusHistories = request?.statusHistories || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-800/50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-red-950 text-red-400 border border-red-800">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-black text-white text-base">
                  {request?.trackingId || 'Loading...'}
                </span>
                {request && (
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                    Source: {request.source}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-400">
                Created: {request?.createdAt ? new Date(request.createdAt).toLocaleString() : ''}
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-950/80 border border-red-800 text-red-200 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-2">
              <Loader2 className="w-8 h-8 animate-spin text-red-500" />
              <span className="text-xs">Loading incident details...</span>
            </div>
          ) : request ? (
            <>
              {/* Status and Priority Banner */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-800/60 border border-slate-700">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">Status:</span>
                  <span
                    className={`text-xs uppercase font-extrabold px-3 py-1 rounded-full border ${
                      request.status === 'REPORTED' ? 'bg-red-950 text-red-300 border-red-800' :
                      request.status === 'VERIFIED' ? 'bg-amber-950 text-amber-300 border-amber-800' :
                      request.status === 'ASSIGNED' ? 'bg-blue-950 text-blue-300 border-blue-800' :
                      request.status === 'IN_PROGRESS' ? 'bg-purple-950 text-purple-300 border-purple-800' :
                      request.status === 'RESOLVED' ? 'bg-emerald-950 text-emerald-300 border-emerald-800' :
                      'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    {request.status}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">Calculated Urgency:</span>
                  <span className="text-sm font-black text-red-400 bg-red-950/80 px-2.5 py-0.5 rounded-lg border border-red-900">
                    {request.priorityScore} pts
                  </span>
                </div>
              </div>

              {/* Citizen & Location Section (Privileged PII) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold uppercase text-[10px]">Requester Contact</span>
                    <span className="text-[9px] text-emerald-400 bg-emerald-950/60 border border-emerald-900 px-1.5 py-0.2 rounded">
                      Audited Access
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-white font-bold text-sm">
                    <User className="w-4 h-4 text-slate-400" />
                    <span>{request.contactName || 'Anonymous Citizen'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-emerald-400 font-mono font-bold">
                    <Phone className="w-3.5 h-3.5" />
                    <a href={`tel:${request.phone}`} className="hover:underline">
                      {request.phone || 'Phone not provided'}
                    </a>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-800 space-y-1.5">
                  <span className="text-slate-400 font-bold uppercase text-[10px]">Location</span>
                  <div className="flex items-start gap-1.5 text-slate-200 font-semibold">
                    <MapPin className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                    <span>{request.address || 'Chennai Area'}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    GPS: {request.lat.toFixed(5)}, {request.lng.toFixed(5)}
                  </div>
                </div>
              </div>

              {/* Needs & Vulnerable Breakdown */}
              <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-800 space-y-2.5">
                <span className="text-slate-400 font-bold uppercase text-[10px] block">
                  Requested Emergency Aid
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {needs.map((n) => (
                    <span
                      key={n}
                      className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-800 text-slate-200 border border-slate-700"
                    >
                      {n}
                    </span>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center gap-3 text-xs text-slate-300">
                  <span className="font-bold text-white">Total People: {request.peopleCount}</span>
                  {request.elderlyCount > 0 && <span className="text-amber-400">Elderly: {request.elderlyCount}</span>}
                  {request.childrenCount > 0 && <span className="text-blue-400">Children: {request.childrenCount}</span>}
                  {request.pregnantCount > 0 && <span className="text-pink-400">Pregnant: {request.pregnantCount}</span>}
                  {request.disabledCount > 0 && <span className="text-purple-400">Disabled: {request.disabledCount}</span>}
                </div>

                {request.medicalNotes && (
                  <div className="mt-2 p-2 rounded bg-red-950/30 border border-red-900/60 text-xs text-red-200">
                    <span className="font-bold block text-[10px] uppercase text-red-400">Medical Notes:</span>
                    {request.medicalNotes}
                  </div>
                )}
              </div>

              {/* Voice Note & Speech-to-Text Transcript */}
              {request.audioUrl && (
                <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold uppercase text-[10px] flex items-center gap-1.5">
                      <Volume2 className="w-3.5 h-3.5 text-red-400" />
                      Citizen Voice Recording
                    </span>
                    <span className="text-[10px] text-slate-400">Plays logged to audit</span>
                  </div>

                  <audio
                    controls
                    src={request.audioUrl}
                    onPlay={handleAudioPlay}
                    className="w-full h-9 rounded"
                  />

                  {request.transcript && (
                    <div className="p-2.5 rounded bg-slate-900 border border-slate-800 text-xs text-slate-200">
                      <span className="font-bold text-slate-400 block text-[10px] uppercase mb-0.5">
                        Speech-to-Text Transcript:
                      </span>
                      <p className="italic">"{request.transcript}"</p>
                    </div>
                  )}
                </div>
              )}

              {/* State Machine Transition Actions */}
              <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700 space-y-3">
                <span className="text-xs font-bold uppercase text-slate-300 block">
                  Coordinator Workflow Actions
                </span>

                <div className="flex flex-wrap items-center gap-2.5">
                  {/* Transition 1: Verify */}
                  {request.status === 'REPORTED' && (
                    <button
                      onClick={() => handleTransition('VERIFIED', 'Coordinator verified emergency urgency and location')}
                      disabled={transitionLoading}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-950 transition active:scale-95"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Verify Request</span>
                    </button>
                  )}

                  {/* Transition 2: Assign */}
                  {request.status === 'VERIFIED' && (
                    <button
                      onClick={() => handleTransition('ASSIGNED', 'Assigned emergency resource and field squad')}
                      disabled={transitionLoading}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-lg shadow-blue-950 transition active:scale-95"
                    >
                      <Send className="w-4 h-4" />
                      <span>Dispatch / Assign</span>
                    </button>
                  )}

                  {/* Transition 3: In Progress */}
                  {request.status === 'ASSIGNED' && (
                    <button
                      onClick={() => handleTransition('IN_PROGRESS', 'Rescue unit actively on scene')}
                      disabled={transitionLoading}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-lg shadow-purple-950 transition active:scale-95"
                    >
                      <Loader2 className="w-4 h-4" />
                      <span>Mark In Progress</span>
                    </button>
                  )}

                  {/* Transition 4: Resolved */}
                  {request.status === 'IN_PROGRESS' && (
                    <button
                      onClick={() => handleTransition('RESOLVED', 'Citizen rescued and evacuated to safety')}
                      disabled={transitionLoading}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-950 transition active:scale-95"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>Mark Resolved</span>
                    </button>
                  )}

                  {/* Reject Option (Allowed from REPORTED, VERIFIED, ASSIGNED) */}
                  {['REPORTED', 'VERIFIED', 'ASSIGNED'].includes(request.status) && (
                    <button
                      onClick={() => setRejecting(!rejecting)}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-950 hover:bg-red-900 text-red-300 font-bold text-xs border border-red-800 transition"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Reject...</span>
                    </button>
                  )}
                </div>

                {/* Reject Reason Input Sub-form */}
                {rejecting && (
                  <div className="p-3 rounded-lg bg-red-950/40 border border-red-900/80 space-y-2 mt-2">
                    <label className="block text-[11px] font-bold text-red-300">
                      Reason for Rejection:
                    </label>
                    <input
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white"
                      placeholder="e.g. Duplicate test submission, outside flood area, false alarm"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setRejecting(false)}
                        className="px-3 py-1 rounded bg-slate-800 text-[11px] text-slate-300"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleTransition('REJECTED', rejectReason)}
                        disabled={transitionLoading}
                        className="px-3 py-1 rounded bg-red-700 text-white text-[11px] font-bold"
                      >
                        Confirm Rejection
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Status History Audit Trail */}
              {statusHistories.length > 0 && (
                <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-800 space-y-2">
                  <span className="text-slate-400 font-bold uppercase text-[10px] block">
                    Workflow Audit Trail ({statusHistories.length} updates)
                  </span>

                  <div className="space-y-2">
                    {statusHistories.map((h) => (
                      <div
                        key={h.id}
                        className="text-xs p-2 rounded bg-slate-900/60 border border-slate-800 flex items-start justify-between gap-2"
                      >
                        <div>
                          <div className="font-semibold text-slate-200">
                            {h.fromStatus} &rarr; <span className="font-bold text-white">{h.toStatus}</span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {h.reason || 'Status update'}
                          </div>
                        </div>
                        <div className="text-right text-[10px] text-slate-500 whitespace-nowrap">
                          <div>{h.changedByName}</div>
                          <div>{new Date(h.timestamp).toLocaleTimeString()}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
