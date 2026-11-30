import React, { useState, useEffect } from 'react';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { OfflineProvider } from './context/OfflineContext';
import Navbar from './components/Navbar';
import OfflineBanner from './components/OfflineBanner';
import CitizenPortal from './pages/CitizenPortal';
import CoordinatorDashboard from './pages/CoordinatorDashboard';
import HouseholdModal from './components/HouseholdModal';
import AuthModal from './components/AuthModal';

function AppContent() {
  const { user } = useAuth();
  const [activeView, setActiveView] = useState('CITIZEN'); // 'CITIZEN' | 'COORDINATOR'
  const [householdOpen, setHouseholdOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  // Auto-switch to coordinator dashboard if user role is coordinator or admin
  useEffect(() => {
    if (user && (user.role === 'COORDINATOR' || user.role === 'ADMIN')) {
      setActiveView('COORDINATOR');
    }
  }, [user]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar
        activeView={activeView}
        onViewChange={setActiveView}
        onOpenHousehold={() => setHouseholdOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <OfflineBanner />

      <main className="flex-1 pb-16">
        {activeView === 'CITIZEN' ? (
          <CitizenPortal />
        ) : (
          <CoordinatorDashboard />
        )}
      </main>

      {/* Modals */}
      <HouseholdModal
        isOpen={householdOpen}
        onClose={() => setHouseholdOpen(false)}
      />

      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
      />

      {/* Footer */}
      <footer className="py-4 border-t border-slate-900 text-center text-xs text-slate-500">
        ReliefHub Emergency Resource Coordination Platform &bull; UN SDG 11 & 13 Disaster Response &bull; Chennai Operations
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <OfflineProvider>
          <AppContent />
        </OfflineProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
