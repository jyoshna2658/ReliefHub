import React, { useState, useEffect } from 'react';
import { apiRequest } from '../api/client';
import { io } from 'socket.io-client';
import CoordinatorMap from '../components/coordinator/CoordinatorMap';
import PriorityQueue from '../components/coordinator/PriorityQueue';
import RequestDetailModal from '../components/coordinator/RequestDetailModal';
import AuditLogModal from '../components/coordinator/AuditLogModal';
import {
  Compass,
  Radio,
  ShieldAlert,
  Clock,
  CheckCircle2,
  AlertTriangle,
  History,
  Activity,
  Layers,
  RefreshCw
} from 'lucide-react';

export default function CoordinatorDashboard() {
  const [requests, setRequests] = useState([]);
  const [zones, setZones] = useState([]);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal / Selection State
  const [selectedRequestId, setSelectedRequestId] = useState(null);
  const [auditOpen, setAuditOpen] = useState(false);
  const [livePulse, setLivePulse] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [reqRes, zoneRes, resRes] = await Promise.all([
        apiRequest('/api/requests'),
        apiRequest('/api/zones'),
        apiRequest('/api/alerts/nearby-help')
      ]);
      setRequests(reqRes.requests || []);
      setZones(zoneRes.zones || []);
      setResources(resRes.helpPoints || []);
    } catch (err) {
      console.error('[Dashboard Load Error]', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    // Socket.IO real-time updates
    const socket = io(import.meta.env.VITE_API_PROXY || window.location.origin);

    socket.on('new_request', (newReq) => {
      console.log('[RealTime] New Emergency Request received via Socket.IO:', newReq.trackingId);
      setRequests((prev) => {
        // Idempotent check
        if (prev.some((r) => r.id === newReq.id || r.uuid === newReq.uuid)) {
          return prev;
        }
        return [
          {
            ...newReq,
            needs: Array.isArray(newReq.needs) ? newReq.needs : JSON.parse(newReq.needs || '[]')
          },
          ...prev
        ];
      });
      // Flash live pulse
      setLivePulse(true);
      setTimeout(() => setLivePulse(false), 2000);
    });

    socket.on('request_updated', (updated) => {
      console.log('[RealTime] Request updated via Socket.IO:', updated.trackingId);
      setRequests((prev) =>
        prev.map((r) =>
          r.id === updated.id
            ? {
                ...r,
                ...updated,
                needs: Array.isArray(updated.needs) ? updated.needs : JSON.parse(updated.needs || '[]')
              }
            : r
        )
      );
      setLivePulse(true);
      setTimeout(() => setLivePulse(false), 2000);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Compute key dashboard metrics
  const totalCount = requests.length;
  const reportedCount = requests.filter((r) => r.status === 'REPORTED').length;
  const highUrgencyCount = requests.filter((r) => r.priorityScore >= 50 && r.status !== 'RESOLVED' && r.status !== 'REJECTED').length;
  const activeOpsCount = requests.filter((r) => r.status === 'ASSIGNED' || r.status === 'IN_PROGRESS').length;
  const resolvedCount = requests.filter((r) => r.status === 'RESOLVED').length;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-4 space-y-4">
      {/* Top Banner & Metrics Row */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-800 text-white shadow-md shadow-blue-950">
            <Compass className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-white tracking-tight">
                Disaster Coordination Dashboard
              </h2>
              <span className={`flex items-center gap-1 text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border transition-all ${
                livePulse
                  ? 'bg-red-950 text-red-400 border-red-700 animate-ping'
                  : 'bg-emerald-950 text-emerald-400 border-emerald-800'
              }`}>
                <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />
                Live Feed
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Chennai Flood Coordination: Velachery, Tambaram & Adyar River Basin
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            onClick={() => setAuditOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition"
            title="View Privacy Audit Log"
          >
            <History className="w-3.5 h-3.5 text-amber-400" />
            <span>Audit Trail</span>
          </button>
          <button
            onClick={loadData}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 transition"
            title="Refresh Dashboard"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-slate-900/80 border border-slate-800 p-3.5 rounded-xl shadow-md">
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
            Total Ingested
          </span>
          <div className="text-2xl font-black text-white mt-0.5">{totalCount}</div>
          <span className="text-[10px] text-slate-500">App, SMS & Social</span>
        </div>

        <div className="bg-red-950/30 border border-red-900/60 p-3.5 rounded-xl shadow-md">
          <span className="text-[10px] uppercase font-bold text-red-400 tracking-wider block">
            Awaiting Verify
          </span>
          <div className="text-2xl font-black text-red-400 mt-0.5">{reportedCount}</div>
          <span className="text-[10px] text-red-400/70">Needs immediate review</span>
        </div>

        <div className="bg-amber-950/30 border border-amber-900/60 p-3.5 rounded-xl shadow-md">
          <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider block">
            High Urgency (&ge;50)
          </span>
          <div className="text-2xl font-black text-amber-300 mt-0.5">{highUrgencyCount}</div>
          <span className="text-[10px] text-amber-400/70">Medical / Trapped / Vulnerable</span>
        </div>

        <div className="bg-blue-950/30 border border-blue-900/60 p-3.5 rounded-xl shadow-md">
          <span className="text-[10px] uppercase font-bold text-blue-400 tracking-wider block">
            Active Operations
          </span>
          <div className="text-2xl font-black text-blue-300 mt-0.5">{activeOpsCount}</div>
          <span className="text-[10px] text-blue-400/70">En route or on-scene</span>
        </div>

        <div className="bg-emerald-950/30 border border-emerald-900/60 p-3.5 rounded-xl shadow-md col-span-2 sm:col-span-1">
          <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider block">
            Resolved Safe
          </span>
          <div className="text-2xl font-black text-emerald-400 mt-0.5">{resolvedCount}</div>
          <span className="text-[10px] text-emerald-400/70">Secured citizens</span>
        </div>
      </div>

      {/* Main Two-Column View: Map (Left) & Priority Queue (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-auto lg:h-[640px]">
        {/* Left Column: Interactive Leaflet Map */}
        <div className="lg:col-span-7 h-[420px] lg:h-full">
          <CoordinatorMap
            requests={requests}
            resources={resources}
            zones={zones}
            selectedRequestId={selectedRequestId}
            onRequestSelect={(req) => setSelectedRequestId(req.id)}
          />
        </div>

        {/* Right Column: Urgency Priority Queue */}
        <div className="lg:col-span-5 h-[520px] lg:h-full">
          <PriorityQueue
            requests={requests}
            zones={zones}
            selectedRequestId={selectedRequestId}
            onRequestSelect={(req) => setSelectedRequestId(req.id)}
          />
        </div>
      </div>

      {/* Request Detail Card Modal */}
      {selectedRequestId && (
        <RequestDetailModal
          requestId={selectedRequestId}
          onClose={() => setSelectedRequestId(null)}
          onStatusUpdated={(updated) => {
            setRequests((prev) =>
              prev.map((r) => (r.id === updated.id ? { ...r, ...updated } : r))
            );
          }}
        />
      )}

      {/* Audit Log Modal */}
      <AuditLogModal
        isOpen={auditOpen}
        onClose={() => setAuditOpen(false)}
      />
    </div>
  );
}
