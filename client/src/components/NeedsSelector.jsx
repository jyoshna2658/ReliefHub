import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { Utensils, Droplets, Home, HeartPulse, LifeBuoy } from 'lucide-react';

export default function NeedsSelector({ selectedNeeds, onChange }) {
  const { t } = useLanguage();

  const options = [
    {
      id: 'FOOD',
      label: t('food'),
      icon: Utensils,
      color: 'border-amber-500 bg-amber-500/10 text-amber-400',
      activeColor: 'bg-amber-600 border-amber-400 text-white shadow-lg shadow-amber-900/50'
    },
    {
      id: 'WATER',
      label: t('water'),
      icon: Droplets,
      color: 'border-blue-500 bg-blue-500/10 text-blue-400',
      activeColor: 'bg-blue-600 border-blue-400 text-white shadow-lg shadow-blue-900/50'
    },
    {
      id: 'SHELTER',
      label: t('shelter'),
      icon: Home,
      color: 'border-emerald-500 bg-emerald-500/10 text-emerald-400',
      activeColor: 'bg-emerald-600 border-emerald-400 text-white shadow-lg shadow-emerald-900/50'
    },
    {
      id: 'MEDICAL',
      label: t('medical'),
      icon: HeartPulse,
      color: 'border-red-500 bg-red-500/10 text-red-400',
      activeColor: 'bg-red-600 border-red-400 text-white shadow-lg shadow-red-900/50'
    },
    {
      id: 'RESCUE',
      label: t('rescue'),
      icon: LifeBuoy,
      color: 'border-orange-500 bg-orange-500/10 text-orange-400',
      activeColor: 'bg-orange-600 border-orange-400 text-white shadow-lg shadow-orange-900/50'
    }
  ];

  const toggleNeed = (id) => {
    if (selectedNeeds.includes(id)) {
      onChange(selectedNeeds.filter((n) => n !== id));
    } else {
      onChange([...selectedNeeds, id]);
    }
  };

  return (
    <div className="w-full">
      <label className="block text-sm font-bold text-slate-300 mb-3 uppercase tracking-wider">
        {t('selectNeeds')}
      </label>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {options.map((opt) => {
          const Icon = opt.icon;
          const isSelected = selectedNeeds.includes(opt.id);

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => toggleNeed(opt.id)}
              className={`flex flex-col items-center justify-center p-3.5 rounded-xl border-2 transition-all duration-150 text-center ${
                isSelected
                  ? opt.activeColor
                  : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:border-slate-600 active:scale-95'
              }`}
            >
              <Icon className="w-8 h-8 mb-1.5" />
              <span className="text-xs font-bold leading-tight">{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
