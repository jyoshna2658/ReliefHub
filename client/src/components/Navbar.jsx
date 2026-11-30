import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useOffline } from '../context/OfflineContext';
import { Wifi, WifiOff, Globe, User, Home, ShieldAlert, RefreshCw } from 'lucide-react';

export default function Navbar({ activeView, onViewChange, onOpenHousehold, onOpenAuth }) {
  const { lang, toggleLanguage, t } = useLanguage();
  const { user } = useAuth();
  const { isOnline, pendingCount, isSyncing, syncPendingRequests } = useOffline();

  return (
    <header className="sticky top-0 z-50 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-4 py-2.5 shadow-lg">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Logo and View Switcher */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-red-600 to-red-800 flex items-center justify-center shadow-md shadow-red-900/40">
            <ShieldAlert className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-base tracking-tight text-white">ReliefHub</span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">
                SDG 11 & 13
              </span>
            </div>
          </div>

          {/* View Switcher Pills */}
          <div className="hidden sm:flex items-center p-1 rounded-xl bg-slate-950 border border-slate-800 text-xs font-bold ml-2">
            <button
              onClick={() => onViewChange('CITIZEN')}
              className={`px-3 py-1 rounded-lg transition ${
                activeView === 'CITIZEN'
                  ? 'bg-red-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Citizen SOS
            </button>
            <button
              onClick={() => onViewChange('COORDINATOR')}
              className={`px-3 py-1 rounded-lg transition ${
                activeView === 'COORDINATOR'
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Coordinator Dashboard
            </button>
          </div>
        </div>

        {/* Right actions: Online status, Language toggle, Household, Role */}
        <div className="flex items-center gap-2">
          {/* Mobile View Toggle */}
          <button
            onClick={() => onViewChange(activeView === 'CITIZEN' ? 'COORDINATOR' : 'CITIZEN')}
            className="sm:hidden text-xs font-bold px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200"
          >
            {activeView === 'CITIZEN' ? 'Dashboard ➔' : 'SOS ➔'}
          </button>

          {/* Online/Offline status pill */}
          <button
            onClick={syncPendingRequests}
            title={isOnline ? 'Online - Emergency Network Connected' : 'Offline - Tap to retry sync'}
            className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-full border transition-all ${
              isOnline
                ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800 hover:bg-emerald-900/50'
                : 'bg-amber-950/80 text-amber-300 border-amber-700 animate-pulse'
            }`}
          >
            {isOnline ? (
              <Wifi className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 text-amber-400" />
            )}
            <span className="hidden xs:inline">
              {isOnline ? 'Online' : 'Offline'}
            </span>
            {pendingCount > 0 && (
              <span className="bg-amber-500 text-slate-950 text-[10px] font-bold px-1.5 py-0.2 rounded-full ml-1">
                {pendingCount}
              </span>
            )}
            {isSyncing && <RefreshCw className="w-3 h-3 animate-spin text-amber-400 ml-1" />}
          </button>

          {/* Tamil / English Toggle */}
          <button
            onClick={toggleLanguage}
            className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
            title="Switch Language"
          >
            <Globe className="w-3.5 h-3.5 text-blue-400" />
            <span>{t('langToggle')}</span>
          </button>

          {/* Household Profile Button */}
          <button
            onClick={onOpenHousehold}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
            title={t('householdProfile')}
          >
            <Home className="w-4 h-4 text-emerald-400" />
          </button>

          {/* Auth / Role Switcher */}
          <button
            onClick={onOpenAuth}
            className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-red-950/50 hover:bg-red-900/60 text-red-200 border border-red-800/80 transition"
          >
            <User className="w-3.5 h-3.5 text-red-400" />
            <span className="capitalize">{user ? user.role.toLowerCase() : 'Demo Roles'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
