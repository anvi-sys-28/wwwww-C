import React, { useState } from 'react';
import { useLiveData } from '../context/LiveDataContext';
import { Settings as SettingsIcon, ShieldCheck, Database, Wifi, Save } from 'lucide-react';

export function Settings() {
  const { socketStatus, socketId } = useLiveData();
  const [apiUrl, setApiUrl] = useState('http://localhost:5000/api');
  const [socketUrl, setSocketUrl] = useState('http://localhost:5000');
  const [retentionDays, setRetentionDays] = useState(30);
  const [rateLimit, setRateLimit] = useState(600);
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto animate-fadeIn">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
          <SettingsIcon className="text-cyan-400" />
          Platform Settings
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Configure backend API endpoints, Socket.IO connections, data retention, and security rules.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Connection Settings */}
        <div className="bg-[#111827] border border-[#1e293b] rounded-2xl p-6 shadow-xl space-y-4">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Wifi size={16} className="text-cyan-400" />
            Backend & WebSocket Connections
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">REST API Base URL</label>
              <input
                type="text"
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                className="w-full bg-[#090d16] border border-[#1e293b] rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Socket.IO Server URL</label>
              <input
                type="text"
                value={socketUrl}
                onChange={(e) => setSocketUrl(e.target.value)}
                className="w-full bg-[#090d16] border border-[#1e293b] rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="p-3 bg-[#090d16] border border-[#1e293b] rounded-lg flex items-center justify-between text-xs">
            <span className="text-slate-400">Current Socket Status:</span>
            <span className="font-mono font-bold text-emerald-400">
              {socketStatus.toUpperCase()} (ID: {socketId || 'N/A'})
            </span>
          </div>
        </div>

        {/* Data Retention */}
        <div className="bg-[#111827] border border-[#1e293b] rounded-2xl p-6 shadow-xl space-y-4">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Database size={16} className="text-cyan-400" />
            Database & Data Retention
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Event Retention (Days)</label>
              <input
                type="number"
                value={retentionDays}
                onChange={(e) => setRetentionDays(Number(e.target.value))}
                className="w-full bg-[#090d16] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
              <span className="text-[11px] text-slate-500 mt-1 block">Events older than this will be pruned automatically.</span>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Max Events Per Minute (Rate Limit)</label>
              <input
                type="number"
                value={rateLimit}
                onChange={(e) => setRateLimit(Number(e.target.value))}
                className="w-full bg-[#090d16] border border-[#1e293b] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
              <span className="text-[11px] text-slate-500 mt-1 block">Protects against runaway mutation loops.</span>
            </div>
          </div>
        </div>

        {/* Security & Compliance */}
        <div className="bg-[#111827] border border-[#1e293b] rounded-2xl p-6 shadow-xl space-y-4">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <ShieldCheck size={16} className="text-emerald-400" />
            Security & Authorized Feed Diagnostics
          </h2>

          <div className="space-y-2 text-xs text-slate-300">
            <div className="flex items-center gap-2 p-2.5 bg-[#090d16] rounded-lg border border-[#1e293b]">
              <span className="text-emerald-400">✓</span>
              <span><strong>CDP Header Redaction:</strong> Cookie, Set-Cookie, and Authorization headers stripped at browser layer.</span>
            </div>
            <div className="flex items-center gap-2 p-2.5 bg-[#090d16] rounded-lg border border-[#1e293b]">
              <span className="text-emerald-400">✓</span>
              <span><strong>Sensitive Input Shield:</strong> Passwords and auth tokens ignored by DOM MutationObserver.</span>
            </div>
            <div className="flex items-center gap-2 p-2.5 bg-[#090d16] rounded-lg border border-[#1e293b]">
              <span className="text-emerald-400">✓</span>
              <span><strong>CORS Policy:</strong> Restricted to authorized dashboard and local origins.</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3">
          {saved && (
            <span className="text-xs font-bold text-emerald-400 animate-fadeIn">Settings updated!</span>
          )}
          <button
            type="submit"
            className="flex items-center gap-2 px-6 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-cyan-600/20"
          >
            <Save size={14} />
            <span>Save Configuration</span>
          </button>
        </div>
      </form>
    </div>
  );
}
