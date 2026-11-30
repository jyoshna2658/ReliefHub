import React, { useState } from 'react';
import {
  AlertCircle,
  Clock,
  Filter,
  Search,
  Users,
  ShieldAlert,
  ChevronRight,
  Flame
} from 'lucide-react';

function formatWaitingTime(dateString) {
  if (!dateString) return 'Just now';
  const diffMs = Date.now() - new Date(dateString).getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = (diffMins / 60).toFixed(1);
  return `${diffHours}h ago`;
}

export default function PriorityQueue({
  requests = [],
  zones = [],
  selectedRequestId,
  onRequestSelect
}) {
  const [filterZone, setFilterZone] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterNeed, setFilterNeed] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Apply filters
  const filteredRequests = requests.filter((req) => {
    // Zone filter
    if (filterZone !== 'ALL' && req.zoneId !== filterZone) {
      return false;
    }
    // Status filter
    if (filterStatus !== 'ALL' && req.status !== filterStatus) {
      return false;
    }
    // Need filter
    if (filterNeed !== 'ALL') {
      const needs = Array.isArray(req.needs) ? req.needs : [];
      if (!needs.includes(filterNeed)) return false;
    }
    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTracking = (req.trackingId || '').toLowerCase().includes(q);
      const matchAddress = (req.address || '').toLowerCase().includes(q);
      const matchContact = (req.contactName || '').toLowerCase().includes(q);
      if (!matchTracking && !matchAddress && !matchContact) return false;
    }
    return true;
  });

  // Strict priority sort descending
  const sortedRequests = [...filteredRequests].sort((a, b) => b.priorityScore - a.priorityScore);

  return (
    <div className="flex flex-col h-full bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
      {/* Header and Filter Controls */}
      <div className="p-4 border-b border-slate-800 bg-slate-800/40 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-red-500 animate-pulse" />
            <h3 className="font-bold text-white text-sm sm:text-base">
              Urgency Priority Queue
            </h3>
          </div>
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-red-950 text-red-400 border border-red-800">
            {sortedRequests.length} Requests
          </span>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by Tracking ID, address, contact..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
          />
        </div>

        {/* Filters Row */}
        <div className="grid grid-cols-3 gap-2 text-xs">
          {/* Zone Filter */}
          <select
            value={filterZone}
            onChange={(e) => setFilterZone(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-slate-200 focus:outline-none"
          >
            <option value="ALL">All Zones</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name} ({z.riskLevel})
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-slate-200 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="REPORTED">Reported</option>
            <option value="VERIFIED">Verified</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
          </select>

          {/* Need Filter */}
          <select
            value={filterNeed}
            onChange={(e) => setFilterNeed(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-slate-200 focus:outline-none"
          >
            <option value="ALL">All Needs</option>
            <option value="RESCUE">Rescue / Boat</option>
            <option value="MEDICAL">Medical</option>
            <option value="FOOD">Food</option>
            <option value="WATER">Water</option>
            <option value="SHELTER">Shelter</option>
          </select>
        </div>
      </div>

      {/* Queue List (Scrollable) */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 max-h-[600px]">
        {sortedRequests.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500">
            No emergency requests match current filters.
          </div>
        ) : (
          sortedRequests.map((req) => {
            const isSelected = selectedRequestId === req.id;
            const needs = Array.isArray(req.needs) ? req.needs : [];
            const isUrgent = req.priorityScore >= 50;
            const totalVulnerable = (req.elderlyCount || 0) + (req.childrenCount || 0) + (req.pregnantCount || 0) + (req.disabledCount || 0);

            return (
              <div
                key={req.id}
                onClick={() => onRequestSelect(req)}
                className={`p-3 rounded-xl border transition-all cursor-pointer relative ${
                  isSelected
                    ? 'bg-red-950/40 border-red-500 shadow-lg ring-1 ring-red-500'
                    : 'bg-slate-800/40 border-slate-800 hover:border-slate-700 hover:bg-slate-800/70'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {/* Priority Score Badge */}
                    <div
                      className={`flex flex-col items-center justify-center w-11 h-11 rounded-lg font-black text-sm border shadow-sm ${
                        isUrgent
                          ? 'bg-red-600 border-red-400 text-white animate-pulse'
                          : req.priorityScore >= 30
                          ? 'bg-amber-600 border-amber-400 text-white'
                          : 'bg-blue-600 border-blue-400 text-white'
                      }`}
                      title={`Priority Score: ${req.priorityScore}`}
                    >
                      <span>{Math.round(req.priorityScore)}</span>
                      <span className="text-[8px] uppercase tracking-tighter opacity-80 leading-none">SCORE</span>
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-xs text-white">
                          {req.trackingId}
                        </span>
                        <span className="text-[10px] uppercase font-bold px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 border border-slate-700">
                          {req.source}
                        </span>
                        {req.duplicateFlag && (
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-800">
                            Dup? {(req.duplicateConfidence * 100).toFixed(0)}%
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-300 font-medium truncate max-w-[200px] sm:max-w-[240px]">
                        {req.address}
                      </div>
                    </div>
                  </div>

                  {/* Status Pill & Waiting Time */}
                  <div className="flex flex-col items-end gap-1">
                    <span
                      className={`text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full border ${
                        req.status === 'REPORTED' ? 'bg-red-950/80 text-red-400 border-red-800' :
                        req.status === 'VERIFIED' ? 'bg-amber-950/80 text-amber-300 border-amber-800' :
                        req.status === 'ASSIGNED' ? 'bg-blue-950/80 text-blue-300 border-blue-800' :
                        req.status === 'IN_PROGRESS' ? 'bg-purple-950/80 text-purple-300 border-purple-800' :
                        'bg-emerald-950/80 text-emerald-300 border-emerald-800'
                      }`}
                    >
                      {req.status}
                    </span>
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-500" />
                      {formatWaitingTime(req.createdAt)}
                    </span>
                  </div>
                </div>

                {/* Bottom Badges: Needs & People */}
                <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                  <div className="flex flex-wrap items-center gap-1">
                    {needs.map((n) => (
                      <span
                        key={n}
                        className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-slate-900 text-slate-300 border border-slate-700"
                      >
                        {n}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 text-slate-400">
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3 text-slate-400" />
                      <strong>{req.peopleCount}</strong>
                    </span>
                    {totalVulnerable > 0 && (
                      <span className="text-amber-400 font-semibold" title="Vulnerable persons (elderly/children/pregnant/disabled)">
                        +{totalVulnerable} vuln
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
