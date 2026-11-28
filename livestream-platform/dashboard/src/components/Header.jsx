import React, { useState, useEffect } from 'react';
import { useLiveData } from '../context/LiveDataContext';
import { RefreshCw, Wifi, WifiOff } from 'lucide-react';

export function Header() {
  const { socketStatus, refreshAllData } = useLiveData();
  const [time, setTime] = useState(new Date().toLocaleTimeString());
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date().toLocaleTimeString()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await refreshAllData();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const isConnected = socketStatus === 'connected';

  return (
    <header className="h-16 bg-[#0f172a] border-b border-[#1e293b] px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <h2 className="text-base font-bold text-white tracking-tight">Real-Time Data Destination</h2>
        <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold">
          Cricket Telemetry
        </span>
      </div>

      <div className="flex items-center gap-4">
        {/* Real-time Socket Connection Pill */}
        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border ${
            isConnected
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
          }`}
        >
          {isConnected ? <Wifi size={13} /> : <WifiOff size={13} />}
          <span>{isConnected ? 'Socket.IO: Live' : `Socket.IO: ${socketStatus}`}</span>
          <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`} />
        </div>

        {/* Time */}
        <div className="hidden md:block font-mono text-xs text-slate-400 bg-[#090d16] px-3 py-1.5 rounded-lg border border-[#1e293b]">
          {time}
        </div>

        {/* Refresh button */}
        <button
          onClick={handleManualRefresh}
          className="p-2 rounded-lg bg-[#1e293b] text-slate-300 hover:text-white hover:bg-[#334155] transition-all"
          title="Refresh Data"
        >
          <RefreshCw size={15} className={isRefreshing ? 'animate-spin text-cyan-400' : ''} />
        </button>
      </div>
    </header>
  );
}
