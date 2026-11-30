import React, { useState, useEffect } from 'react';
import { apiRequest } from '../../api/client';
import { X, ShieldCheck, RefreshCw, Loader2, Clock, User, Eye } from 'lucide-react';

export default function AuditLogModal({ isOpen, onClose }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/api/audit-logs?limit=50');
      setLogs(res.logs || []);
    } catch (err) {
      console.warn('[AuditLogs Fetch Error]', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchLogs();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-800/40">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="font-bold text-white text-base">Immutable Privacy & Operations Audit Log</h3>
              <p className="text-[11px] text-slate-400">Append-only compliance log (No edits or deletes allowed)</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchLogs}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
              title="Refresh Logs"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Log Table */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="py-20 flex justify-center text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-16 text-slate-500 text-xs">
              No audit logs recorded yet.
            </div>
          ) : (
            <div className="space-y-2">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-slate-800/40 border border-slate-800 text-xs flex items-start justify-between gap-3 hover:bg-slate-800/60 transition"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                          log.action.includes('PHONE') || log.action.includes('AUDIO') || log.action.includes('MEDICAL')
                            ? 'bg-amber-950 text-amber-300 border border-amber-800'
                            : log.action.includes('VERIFY')
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : 'bg-blue-950 text-blue-300 border border-blue-800'
                        }`}
                      >
                        {log.action.replace('_', ' ')}
                      </span>
                      <span className="text-white font-bold">{log.userName}</span>
                      <span className="text-[10px] uppercase text-slate-400 font-mono">({log.userRole})</span>
                    </div>

                    <div className="text-slate-300">
                      {log.details || `Performed ${log.action} on ${log.entityType}`}
                    </div>
                  </div>

                  <div className="text-right text-[11px] text-slate-400 whitespace-nowrap flex flex-col items-end">
                    <span>{new Date(log.timestamp).toLocaleDateString()}</span>
                    <span className="font-mono text-slate-500">{new Date(log.timestamp).toLocaleTimeString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
