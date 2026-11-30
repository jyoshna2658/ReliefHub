import React from 'react';
import { useOffline } from '../context/OfflineContext';
import { useLanguage } from '../context/LanguageContext';
import { WifiOff, AlertTriangle, RefreshCw } from 'lucide-react';

export default function OfflineBanner() {
  const { isOnline, pendingCount, isSyncing, syncPendingRequests, lastSyncResult } = useOffline();
  const { t } = useLanguage();

  if (isOnline && !lastSyncResult) return null;

  return (
    <div className="w-full">
      {!isOnline && (
        <div className="bg-amber-950/90 border-b border-amber-800 text-amber-200 px-4 py-2.5 text-xs sm:text-sm flex items-center justify-between gap-2 shadow-inner">
          <div className="flex items-center gap-2">
            <WifiOff className="w-4 h-4 text-amber-400 flex-shrink-0 animate-pulse" />
            <span>{t('offlineBanner')}</span>
          </div>
          {pendingCount > 0 && (
            <button
              onClick={syncPendingRequests}
              disabled={isSyncing}
              className="flex items-center gap-1.5 bg-amber-800 hover:bg-amber-700 text-amber-100 px-2.5 py-1 rounded text-xs font-bold whitespace-nowrap transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{pendingCount} {t('pendingItems')}</span>
            </button>
          )}
        </div>
      )}

      {lastSyncResult && isOnline && (
        <div className="bg-emerald-950/90 border-b border-emerald-800 text-emerald-200 px-4 py-2 text-xs flex items-center justify-between">
          <span>{lastSyncResult.message}</span>
          <span className="text-emerald-400/80 text-[10px]">Just now</span>
        </div>
      )}
    </div>
  );
}
