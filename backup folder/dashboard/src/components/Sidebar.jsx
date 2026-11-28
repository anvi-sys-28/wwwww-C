import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Trophy,
  Terminal,
  Radio,
  Sliders,
  Settings,
  ShieldCheck
} from 'lucide-react';

const navigation = [
  { name: 'Overview', to: '/', icon: LayoutDashboard },
  { name: 'Live Matches', to: '/matches', icon: Trophy },
  { name: 'Live Event Console', to: '/console', icon: Terminal },
  { name: 'Source Management', to: '/sources', icon: Radio },
  { name: 'Monitoring Config', to: '/config', icon: Sliders },
  { name: 'Settings', to: '/settings', icon: Settings },
];

export function Sidebar() {
  return (
    <aside className="w-64 bg-[#0c1222] border-r border-[#1e293b] flex flex-col min-h-screen">
      {/* Brand Header */}
      <div className="h-16 flex items-center gap-3 px-6 border-b border-[#1e293b]">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
          <Radio size={18} className="text-white" />
        </div>
        <div>
          <h1 className="text-sm font-bold text-white tracking-tight leading-none">LiveStream</h1>
          <span className="text-[10px] font-mono text-cyan-400 font-semibold">DESTINATION DASHBOARD</span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-6 space-y-1">
        {navigation.map((item) => (
          <NavLink
            key={item.name}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60 border border-transparent'
              }`
            }
          >
            <item.icon size={16} />
            <span>{item.name}</span>
          </NavLink>
        ))}
      </nav>

      {/* Compliance / Security Badge at bottom */}
      <div className="p-4 border-t border-[#1e293b]">
        <div className="bg-[#111827] border border-[#1e293b] rounded-xl p-3">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold mb-1">
            <ShieldCheck size={14} />
            <span>Authorized Feed Mode</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-tight">
            Zero credentials or auth tokens retained. Diagnostics restricted to permitted sources.
          </p>
        </div>
      </div>
    </aside>
  );
}
