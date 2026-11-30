import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useOffline } from '../context/OfflineContext';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';
import SOSButton from '../components/SOSButton';
import NeedsSelector from '../components/NeedsSelector';
import VulnerableCounter from '../components/VulnerableCounter';
import VoiceRecorder from '../components/VoiceRecorder';
import SmsFallbackButton from '../components/SmsFallbackButton';
import TrackingView from '../components/TrackingView';
import NearbyHelpMap from '../components/NearbyHelpMap';
import AlertsFeed from '../components/AlertsFeed';
import { CheckCircle2, ArrowRight, ShieldCheck, MapPin, Radio, HeartPulse, Loader2 } from 'lucide-react';

export default function CitizenPortal() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { isOnline, queueOfflineRequest } = useOffline();

  // Citizen Workflow Phase:
  // 'IDLE' -> 'ENRICH_NEEDS' -> 'TRACKING'
  const [stage, setStage] = useState('IDLE');
  const [activeTrackingId, setActiveTrackingId] = useState(null);
  const [currentRequest, setCurrentRequest] = useState(null);
  const [userCoordinates, setUserCoordinates] = useState({ lat: 12.9759, lng: 80.2212 });

  // Enrichment fields
  const [selectedNeeds, setSelectedNeeds] = useState(['RESCUE', 'FOOD']);
  const [counts, setCounts] = useState({
    peopleCount: 1,
    elderly: 0,
    children: 0,
    pregnant: 0,
    disabled: 0
  });
  const [voiceData, setVoiceData] = useState(null); // { audioUrl, transcript }
  const [isSubmittingEnrichment, setIsSubmittingEnrichment] = useState(false);

  // Active Bottom Tab: 'HELP_MAP' | 'ALERTS'
  const [bottomTab, setBottomTab] = useState('HELP_MAP');

  // Triggered when 1-tap SOS succeeds (online or offline)
  const handleSosReported = ({ request, trackingId, uuid, coordinates }) => {
    setCurrentRequest(request);
    setActiveTrackingId(trackingId);
    if (coordinates) setUserCoordinates(coordinates);
    setStage('ENRICH_NEEDS');
  };

  // Submit enriched details
  const handleEnrichSubmit = async () => {
    if (!currentRequest) return;
    setIsSubmittingEnrichment(true);

    const enrichedPayload = {
      uuid: currentRequest.uuid,
      lat: userCoordinates.lat,
      lng: userCoordinates.lng,
      address: currentRequest.address,
      needs: selectedNeeds,
      peopleCount: counts.peopleCount,
      elderlyCount: counts.elderly,
      childrenCount: counts.children,
      pregnantCount: counts.pregnant,
      disabledCount: counts.disabled,
      audioUrl: voiceData?.audioUrl || currentRequest.audioUrl || null,
      transcript: voiceData?.transcript || currentRequest.transcript || null,
      originalCreatedAt: currentRequest.originalCreatedAt || new Date().toISOString()
    };

    try {
      if (isOnline) {
        const res = await apiRequest('/api/requests', {
          method: 'POST',
          body: enrichedPayload
        });
        setCurrentRequest(res.request);
      } else {
        await queueOfflineRequest(enrichedPayload);
      }
      setStage('TRACKING');
    } catch (err) {
      console.warn('[Enrich Error]', err);
      // Proceed to tracking even if offline
      setStage('TRACKING');
    } finally {
      setIsSubmittingEnrichment(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      {/* STAGE 1: IDLE / 1-TAP SOS */}
      {stage === 'IDLE' && (
        <div className="space-y-6">
          <div className="text-center space-y-1">
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {t('sosButton')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
              Single-tap emergency dispatch for Chennai flood inundation areas (Velachery, Tambaram, Adyar).
            </p>
          </div>

          <SOSButton onSosSuccess={handleSosReported} />

          {/* Quick Helplines & SMS Fallback */}
          <SmsFallbackButton
            coordinates={userCoordinates}
            selectedNeeds={selectedNeeds}
            peopleCount={counts.peopleCount}
          />
        </div>
      )}

      {/* STAGE 2: ENRICH REQUEST (Needs, People Count, Voice Note) */}
      {stage === 'ENRICH_NEEDS' && (
        <div className="space-y-5 animate-fade-in">
          {/* Success Banner from Step 1 */}
          <div className="bg-emerald-950/80 border border-emerald-800 rounded-2xl p-4 flex items-center justify-between shadow-xl">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 flex-shrink-0" />
              <div>
                <div className="text-sm font-bold text-white">
                  {t('sentSuccess')}
                </div>
                <div className="text-xs text-emerald-300 font-mono">
                  {t('trackingIdLabel')}: <strong>{activeTrackingId}</strong>
                </div>
              </div>
            </div>
            <button
              onClick={() => setStage('TRACKING')}
              className="text-xs font-bold text-emerald-300 hover:text-white underline whitespace-nowrap"
            >
              Skip to Live Tracking &rarr;
            </button>
          </div>

          {/* Needs Multi-Select */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl">
            <NeedsSelector
              selectedNeeds={selectedNeeds}
              onChange={setSelectedNeeds}
            />
          </div>

          {/* Vulnerable Counts */}
          <VulnerableCounter counts={counts} onChange={setCounts} />

          {/* Voice Recorder */}
          <VoiceRecorder onVoiceRecorded={setVoiceData} />

          {/* Submit Enrichment Details */}
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={handleEnrichSubmit}
              disabled={isSubmittingEnrichment}
              className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white font-black py-4 px-6 rounded-2xl shadow-xl shadow-red-950 active:scale-98 transition text-sm sm:text-base tracking-wide uppercase"
            >
              {isSubmittingEnrichment ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <ArrowRight className="w-5 h-5" />
              )}
              <span>{t('submitDetails')}</span>
            </button>
          </div>
        </div>
      )}

      {/* STAGE 3: LIVE TRACKING */}
      {stage === 'TRACKING' && activeTrackingId && (
        <TrackingView
          trackingId={activeTrackingId}
          onBack={() => setStage('IDLE')}
          onMarkedSafe={() => setStage('IDLE')}
        />
      )}

      {/* DISASTER AWARENESS TABS (Help Centers & Flood Alerts) */}
      <div className="pt-4 border-t border-slate-800">
        <div className="flex rounded-xl bg-slate-900 p-1 border border-slate-800 mb-4 text-xs font-bold">
          <button
            onClick={() => setBottomTab('HELP_MAP')}
            className={`flex-1 py-2 rounded-lg transition ${
              bottomTab === 'HELP_MAP'
                ? 'bg-slate-800 text-emerald-400 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t('nearbyHelpTitle')}
          </button>
          <button
            onClick={() => setBottomTab('ALERTS')}
            className={`flex-1 py-2 rounded-lg transition ${
              bottomTab === 'ALERTS'
                ? 'bg-slate-800 text-amber-400 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t('alertsTitle')}
          </button>
        </div>

        {bottomTab === 'HELP_MAP' ? (
          <NearbyHelpMap userCoords={userCoordinates} />
        ) : (
          <AlertsFeed />
        )}
      </div>
    </div>
  );
}
