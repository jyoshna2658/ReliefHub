import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';
import { X, Save, Home, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';

export default function HouseholdModal({ isOpen, onClose }) {
  const { t } = useLanguage();
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    headName: '',
    phone: '',
    address: '',
    totalMembers: 1,
    elderlyCount: 0,
    childrenCount: 0,
    pregnantCount: 0,
    disabledCount: 0,
    medicalNotes: ''
  });

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [successMsg, setSuccessMsg] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    
    // Auto populate from user or existing household
    if (user) {
      setFormData((prev) => ({
        ...prev,
        headName: prev.headName || user.name || '',
        phone: prev.phone || user.phone || ''
      }));

      // Fetch saved profile if exists
      setFetching(true);
      apiRequest('/api/household/profile')
        .then((res) => {
          if (res.household) {
            setFormData({
              headName: res.household.headName || '',
              phone: res.household.phone || '',
              address: res.household.address || '',
              totalMembers: res.household.totalMembers || 1,
              elderlyCount: res.household.elderlyCount || 0,
              childrenCount: res.household.childrenCount || 0,
              pregnantCount: res.household.pregnantCount || 0,
              disabledCount: res.household.disabledCount || 0,
              medicalNotes: res.household.medicalNotes || ''
            });
          }
        })
        .catch((err) => {
          console.warn('[Household] Could not fetch saved profile:', err.message);
        })
        .finally(() => setFetching(false));
    }
  }, [isOpen, user]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      setErrorMsg('Please log in with a citizen account to save your household profile');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(false);

    try {
      await apiRequest('/api/household/profile', {
        method: 'POST',
        body: formData
      });
      setSuccessMsg(true);
      setTimeout(() => {
        setSuccessMsg(false);
        onClose();
      }, 1500);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save household profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-800/40">
          <div className="flex items-center gap-2">
            <Home className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-white text-base">{t('householdProfile')}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {errorMsg && (
            <div className="flex items-center gap-2 text-xs text-red-300 bg-red-950/60 p-3 rounded-lg border border-red-800">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-center gap-2 text-xs text-emerald-300 bg-emerald-950/60 p-3 rounded-lg border border-emerald-800">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{t('householdSaved')}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Head of Family / Name</label>
            <input
              type="text"
              required
              value={formData.headName}
              onChange={(e) => setFormData({ ...formData, headName: e.target.value })}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              placeholder="e.g. Ravi Kumar"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Contact Phone</label>
              <input
                type="tel"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                placeholder="+919840111111"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Total Family Members</label>
              <input
                type="number"
                min="1"
                value={formData.totalMembers}
                onChange={(e) => setFormData({ ...formData, totalMembers: parseInt(e.target.value, 10) || 1 })}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Home Address / Landmark</label>
            <textarea
              required
              rows="2"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              placeholder="Door No, Street Name, Area (e.g. Ram Nagar, Velachery, Chennai)"
            />
          </div>

          {/* Vulnerable Counts */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Elderly (60+)</label>
              <input
                type="number"
                min="0"
                value={formData.elderlyCount}
                onChange={(e) => setFormData({ ...formData, elderlyCount: parseInt(e.target.value, 10) || 0 })}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Children (&lt;12)</label>
              <input
                type="number"
                min="0"
                value={formData.childrenCount}
                onChange={(e) => setFormData({ ...formData, childrenCount: parseInt(e.target.value, 10) || 0 })}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Pregnant</label>
              <input
                type="number"
                min="0"
                value={formData.pregnantCount}
                onChange={(e) => setFormData({ ...formData, pregnantCount: parseInt(e.target.value, 10) || 0 })}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Disabled</label>
              <input
                type="number"
                min="0"
                value={formData.disabledCount}
                onChange={(e) => setFormData({ ...formData, disabledCount: parseInt(e.target.value, 10) || 0 })}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Special Medical Notes</label>
            <textarea
              rows="2"
              value={formData.medicalNotes}
              onChange={(e) => setFormData({ ...formData, medicalNotes: e.target.value })}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              placeholder="e.g. Dialysis patient, wheelchair required, infant baby food needed"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-bold text-white shadow-lg shadow-emerald-950 transition"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{t('saveHousehold')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
