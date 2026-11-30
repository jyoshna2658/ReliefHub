import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { Users, UserPlus, Baby, HeartHandshake, ShieldCheck } from 'lucide-react';

export default function VulnerableCounter({ counts, onChange }) {
  const { t } = useLanguage();

  const handleUpdate = (field, delta) => {
    const current = counts[field] || 0;
    const next = Math.max(0, current + delta);
    onChange({
      ...counts,
      [field]: next
    });
  };

  const vulnerableFields = [
    { key: 'elderly', label: t('elderly'), icon: UserPlus },
    { key: 'children', label: t('children'), icon: Baby },
    { key: 'pregnant', label: t('pregnant'), icon: HeartHandshake },
    { key: 'disabled', label: t('disabled'), icon: ShieldCheck },
  ];

  return (
    <div className="w-full bg-slate-800/60 border border-slate-700/80 rounded-xl p-4 space-y-4">
      {/* Total People Trapped */}
      <div className="flex items-center justify-between bg-slate-900/60 p-3 rounded-lg border border-slate-700">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-red-950 text-red-400 border border-red-800/60">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-white">{t('peopleCount')}</div>
            <div className="text-[11px] text-slate-400">Total family/group members</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => handleUpdate('peopleCount', -1)}
            disabled={(counts.peopleCount || 1) <= 1}
            className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-lg font-bold text-slate-200 border border-slate-600 flex items-center justify-center active:scale-95"
          >
            -
          </button>
          <span className="text-lg font-extrabold text-white w-6 text-center">
            {counts.peopleCount || 1}
          </span>
          <button
            type="button"
            onClick={() => handleUpdate('peopleCount', 1)}
            className="w-9 h-9 rounded-lg bg-red-700 hover:bg-red-600 text-lg font-bold text-white flex items-center justify-center active:scale-95 shadow-md shadow-red-900/40"
          >
            +
          </button>
        </div>
      </div>

      {/* Vulnerable breakdown */}
      <div>
        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5">
          {t('vulnerableHeader')}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {vulnerableFields.map((item) => {
            const Icon = item.icon;
            const val = counts[item.key] || 0;

            return (
              <div
                key={item.key}
                className="flex items-center justify-between bg-slate-900/40 px-3 py-2 rounded-lg border border-slate-800"
              >
                <div className="flex items-center gap-2">
                  <Icon className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-medium text-slate-300">{item.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleUpdate(item.key, -1)}
                    disabled={val <= 0}
                    className="w-7 h-7 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-xs font-bold text-slate-200 border border-slate-700 flex items-center justify-center"
                  >
                    -
                  </button>
                  <span className="text-xs font-bold text-amber-300 w-4 text-center">
                    {val}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleUpdate(item.key, 1)}
                    className="w-7 h-7 rounded bg-slate-700 hover:bg-slate-600 text-xs font-bold text-slate-100 flex items-center justify-center"
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
