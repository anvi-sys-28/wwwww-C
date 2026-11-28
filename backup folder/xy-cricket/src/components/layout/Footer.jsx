import React from 'react';
import { Link } from 'react-router-dom';
import { Radio, ShieldCheck } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-[#0a192f] text-slate-400 border-t border-[#1b2b48] mt-16 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand Col */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded bg-gradient-to-tr from-sky-500 to-cyan-400 flex items-center justify-center font-black text-white text-sm">
                XY
              </div>
              <span className="text-base font-black text-white tracking-tight">
                XY <span className="text-cyan-400">CRICKET</span>
              </span>
            </div>
            <p className="text-slate-400 leading-relaxed text-[11px]">
              Fastest real-time ball-by-ball cricket scores, schedules, scorecards, series standings, and telemetry insights powered by LiveStream Browser.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-3">Live Center</h4>
            <ul className="space-y-1.5 text-[11px]">
              <li><Link to="/live" className="hover:text-cyan-400">Live Match Scores</Link></li>
              <li><Link to="/schedule" className="hover:text-cyan-400">Upcoming Fixtures</Link></li>
              <li><Link to="/results" className="hover:text-cyan-400">Recent Results</Link></li>
              <li><Link to="/series" className="hover:text-cyan-400">Series Standings</Link></li>
            </ul>
          </div>

          {/* Tournaments */}
          <div>
            <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-3">Tournaments</h4>
            <ul className="space-y-1.5 text-[11px]">
              <li><Link to="/series" className="hover:text-cyan-400">ICC World Championship 2026</Link></li>
              <li><Link to="/series" className="hover:text-cyan-400">T20 International Cup</Link></li>
              <li><Link to="/series" className="hover:text-cyan-400">Border-Gavaskar Trophy</Link></li>
              <li><Link to="/teams" className="hover:text-cyan-400">International Rankings</Link></li>
            </ul>
          </div>

          {/* Compliance & Source Info */}
          <div>
            <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-emerald-400" />
              <span>Data Architecture</span>
            </h4>
            <p className="text-[11px] leading-relaxed text-slate-400">
              Live score events are ingested via authorized monitoring and synchronized in real time via Socket.IO without manual browser refreshes.
            </p>
            <div className="mt-3 font-mono text-[10px] text-cyan-400">
              Local Node.js Stream • Port 5000
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-[#1b2b48] flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500">
          <div>
            © {new Date().getFullYear()} XY CRICKET Platform. All rights reserved. Original visual identity.
          </div>
          <div className="flex gap-4 mt-2 sm:mt-0">
            <span className="hover:text-slate-400 cursor-pointer">Terms of Service</span>
            <span className="hover:text-slate-400 cursor-pointer">Privacy Policy</span>
            <span className="hover:text-slate-400 cursor-pointer">Telemetry Diagnostic</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
