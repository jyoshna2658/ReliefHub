import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { PhoneCall, MessageSquareShare } from 'lucide-react';

export default function SmsFallbackButton({ coordinates, selectedNeeds = [], peopleCount = 1 }) {
  const { t } = useLanguage();

  const lat = coordinates?.lat || 12.9759;
  const lng = coordinates?.lng || 80.2212;
  const needsText = selectedNeeds.length ? selectedNeeds.join('/') : 'RESCUE';
  const smsBody = `SOS ${lat},${lng} ${needsText} ${peopleCount}PPL`;
  
  // Standard emergency helpline in India (Tamil Nadu State Disaster Management: 1077 / National 112)
  const helplineNumber = "112";

  // SMS URI format: sms:112?body=...
  const smsUrl = `sms:${helplineNumber}?body=${encodeURIComponent(smsBody)}`;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
      {/* 1. Direct Helpline Call */}
      <a
        href={`tel:${helplineNumber}`}
        className="flex items-center justify-center gap-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-bold py-3 px-4 rounded-xl text-xs sm:text-sm active:scale-95 transition shadow-md"
      >
        <PhoneCall className="w-4 h-4 text-emerald-400" />
        <span>{t('callHelpline')}</span>
      </a>

      {/* 2. SMS Fallback Button */}
      <a
        href={smsUrl}
        className="flex items-center justify-center gap-2.5 bg-amber-950/70 hover:bg-amber-900/80 text-amber-200 border border-amber-800 font-bold py-3 px-4 rounded-xl text-xs sm:text-sm active:scale-95 transition shadow-md"
      >
        <MessageSquareShare className="w-4 h-4 text-amber-400" />
        <span>{t('smsFallback')}</span>
      </a>
    </div>
  );
}
