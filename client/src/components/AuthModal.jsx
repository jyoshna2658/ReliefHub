import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { X, User, ShieldCheck, HeartHandshake, Compass, Lock, Loader2 } from 'lucide-react';

export default function AuthModal({ isOpen, onClose }) {
  const { user, login, register, switchRole, logout } = useAuth();
  const { t } = useLanguage();

  const [mode, setMode] = useState('demo'); // 'demo' | 'login' | 'register'
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('CITIZEN');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  if (!isOpen) return null;

  const demoRoles = [
    {
      role: 'CITIZEN',
      title: 'Citizen (Disaster Side)',
      desc: 'Test 1-tap SOS, voice recording, Tamil toggle, offline sync & tracking',
      icon: User,
      color: 'hover:border-red-500 hover:bg-red-950/30'
    },
    {
      role: 'VOLUNTEER',
      title: 'Volunteer (Field Squad)',
      desc: 'Test task acceptance, live GPS location sharing, proof photo upload',
      icon: HeartHandshake,
      color: 'hover:border-blue-500 hover:bg-blue-950/30'
    },
    {
      role: 'COORDINATOR',
      title: 'Coordinator / NGO Admin',
      desc: 'Test live map, priority queue, matching, state machine & privacy audit',
      icon: Compass,
      color: 'hover:border-emerald-500 hover:bg-emerald-950/30'
    },
    {
      role: 'ADMIN',
      title: 'System Admin',
      desc: 'Access full disaster simulator, CSV export & system controls',
      icon: ShieldCheck,
      color: 'hover:border-purple-500 hover:bg-purple-950/30'
    }
  ];

  const handleRoleSwitch = async (targetRole) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      await switchRole(targetRole);
      onClose();
    } catch (err) {
      setErrorMsg('Failed to switch role: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      await login(identifier, password);
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      await register({ name, phone: identifier, password, role });
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-800/40">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-red-400" />
            <h3 className="font-bold text-white text-base">Account & Role Switcher</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 border-b border-slate-800 text-xs font-bold text-center">
          <button
            onClick={() => setMode('demo')}
            className={`py-2.5 transition ${mode === 'demo' ? 'bg-slate-800 text-white border-b-2 border-red-500' : 'text-slate-400 hover:text-slate-200'}`}
          >
            1-Click Demo
          </button>
          <button
            onClick={() => setMode('login')}
            className={`py-2.5 transition ${mode === 'login' ? 'bg-slate-800 text-white border-b-2 border-red-500' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Sign In
          </button>
          <button
            onClick={() => setMode('register')}
            className={`py-2.5 transition ${mode === 'register' ? 'bg-slate-800 text-white border-b-2 border-red-500' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Sign Up
          </button>
        </div>

        <div className="p-4 sm:p-5">
          {errorMsg && (
            <div className="text-xs text-red-400 bg-red-950/60 p-2.5 rounded-lg border border-red-800 mb-3">
              {errorMsg}
            </div>
          )}

          {user && (
            <div className="mb-4 p-3 rounded-xl bg-slate-800/80 border border-slate-700 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-400 block">Logged in as:</span>
                <span className="text-sm font-bold text-white">{user.name}</span>
                <span className="text-xs text-red-400 block font-semibold uppercase">{user.role}</span>
              </div>
              <button
                onClick={logout}
                className="text-xs text-slate-400 hover:text-red-400 underline font-semibold"
              >
                Sign Out
              </button>
            </div>
          )}

          {/* Mode 1: 1-Click Demo Switcher */}
          {mode === 'demo' && (
            <div className="space-y-2.5">
              <p className="text-xs text-slate-400 mb-3">
                Switch instantly between the 4 platform user roles to test all perspective flows:
              </p>
              {demoRoles.map((item) => {
                const Icon = item.icon;
                const isCurrent = user?.role === item.role;
                return (
                  <button
                    key={item.role}
                    onClick={() => handleRoleSwitch(item.role)}
                    disabled={loading}
                    className={`w-full text-left p-3 rounded-xl border flex items-center gap-3 transition ${
                      isCurrent
                        ? 'border-red-500 bg-red-950/40 text-white ring-1 ring-red-500'
                        : `border-slate-800 bg-slate-800/40 text-slate-300 ${item.color}`
                    }`}
                  >
                    <div className="p-2 rounded-lg bg-slate-800 text-slate-200">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span>{item.title}</span>
                        {isCurrent && <span className="text-[10px] text-red-400 font-semibold">(Active)</span>}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{item.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Mode 2: Custom Login */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Phone or Email</label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                  placeholder="e.g. +919840111111 or citizen@reliefhub.org"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                  placeholder="••••••••"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Sign In
              </button>
            </form>
          )}

          {/* Mode 3: Register */}
          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                  placeholder="e.g. Ravi Kumar"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Phone Number</label>
                <input
                  type="tel"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                  placeholder="+919840111111"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                  placeholder="••••••••"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                >
                  <option value="CITIZEN">Citizen (Disaster Side)</option>
                  <option value="VOLUNTEER">Volunteer (Field Squad)</option>
                  <option value="COORDINATOR">Coordinator (Organisation Side)</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Create Account
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
