import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getPendingOfflineRequests, removeOfflineRequest, getPendingCount, saveOfflineRequest } from '../db/offlineDb';
import { apiRequest } from '../api/client';

const OfflineContext = createContext();

export function OfflineProvider({ children }) {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncResult, setLastSyncResult] = useState(null);

  const refreshPendingCount = useCallback(async () => {
    try {
      const count = await getPendingCount();
      setPendingCount(count);
    } catch (e) {
      console.warn('[OfflineContext] Failed to count pending requests:', e);
    }
  }, []);

  const syncPendingRequests = useCallback(async () => {
    if (!navigator.onLine || isSyncing) return;
    
    setIsSyncing(true);
    let syncedCount = 0;
    try {
      const pending = await getPendingOfflineRequests();
      for (const req of pending) {
        try {
          await apiRequest('/api/requests', {
            method: 'POST',
            body: req
          });
          await removeOfflineRequest(req.uuid);
          syncedCount++;
        } catch (err) {
          console.error('[OfflineSync] Failed to sync request', req.uuid, err);
          // If still offline, break
          if (err.isOffline) break;
        }
      }
      await refreshPendingCount();
      if (syncedCount > 0) {
        setLastSyncResult({
          time: new Date(),
          message: `Successfully synced ${syncedCount} offline requests to emergency network!`
        });
      }
    } catch (err) {
      console.error('[OfflineSync Error]', err);
    } finally {
      setIsSyncing(false);
    }
  }, [isSyncing, refreshPendingCount]);

  useEffect(() => {
    refreshPendingCount();

    const handleOnline = () => {
      console.log('[Network] Device came back ONLINE. Triggering auto-sync...');
      setIsOnline(true);
      syncPendingRequests();
    };

    const handleOffline = () => {
      console.log('[Network] Device went OFFLINE.');
      setIsOnline(false);
    };

    const handleSwMessage = (event) => {
      if (event.data && event.data.type === 'TRIGGER_OFFLINE_SYNC') {
        syncPendingRequests();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
    };
  }, [syncPendingRequests, refreshPendingCount]);

  const queueOfflineRequest = async (requestData) => {
    await saveOfflineRequest(requestData);
    await refreshPendingCount();
    // Try to sync immediately if online
    if (navigator.onLine) {
      syncPendingRequests();
    }
  };

  return (
    <OfflineContext.Provider
      value={{
        isOnline,
        pendingCount,
        isSyncing,
        lastSyncResult,
        queueOfflineRequest,
        syncPendingRequests,
        refreshPendingCount
      }}
    >
      {children}
    </OfflineContext.Provider>
  );
}

export function useOffline() {
  return useContext(OfflineContext);
}
