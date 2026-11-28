import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Menu,
  Search,
  Radio,
  Calendar,
  Gift,
  Sparkles,
  Rocket,
  Layers,
  Gamepad2,
  Tv,
  ChevronDown,
  Globe,
  Wallet,
  UserCheck,
  ArrowLeft,
  LogOut
} from 'lucide-react';

export default function ParimatchHeader({
  activeNavTab,
  setActiveNavTab,
  onToggleSidebar,
  onOpenLogin,
  onOpenSignup,
  isLoggedIn,
  walletBalance,
  onOpenSearch
}) {
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [currentLang, setCurrentLang] = useState('EN');

  const NAV_TABS = [
    { id: 'upcoming', label: 'Upcoming events', icon: Calendar, clickable: false },
    { id: 'promotions', label: 'Promotions', icon: Gift, clickable: false },
    { id: 'live-casino', label: 'Live Casino', icon: Sparkles, clickable: false },
    { id: 'instant-games', label: 'Instant Games', icon: Rocket, clickable: false },
    { id: 'slots', label: 'Slots', icon: Layers, clickable: false },
    { id: 'virtual-sport', label: 'Virtual Sport', icon: Gamepad2, clickable: false },
    { id: 'tv-games', label: 'TV Games', icon: Tv, clickable: false },
  ];

  const LANGUAGES = [
    { code: 'EN', name: 'English', flag: '🇬🇧' },
    { code: 'HI', name: 'हिन्दी', flag: '🇮🇳' },
    { code: 'BN', name: 'বাংলা', flag: '🇧🇩' },
    { code: 'ES', name: 'Español', flag: '🇪🇸' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#141414] border-b border-[#242424] text-white select-none">
      <div className="w-full px-2 sm:px-4 lg:px-6">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2">
          
          {/* Left: Hamburger & Logo */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (onToggleSidebar) onToggleSidebar();
              }}
              className="p-1.5 sm:p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#202020] transition-colors cursor-pointer"
              title="Toggle Sports Menu"
              aria-label="Toggle Navigation"
            >
              <Menu className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>

            {/* XY BET Brand Logo */}
            <Link to="/play" className="flex items-center gap-1.5 cursor-pointer">
              <div className="flex items-center font-black tracking-tighter text-xl sm:text-2xl italic">
                <span className="text-[#ffde00] drop-shadow-[0_2px_8px_rgba(255,222,0,0.5)]">
                  XY
                </span>
                <span className="bg-[#ffde00] text-black px-1.5 py-0.5 ml-1 rounded-sm not-italic font-black text-sm sm:text-base tracking-normal">
                  BET
                </span>
              </div>
            </Link>

            {/* Quick Link back to Stats / Cricket portal */}
            <Link
              to="/live"
              className="hidden xl:inline-flex items-center gap-1 ml-2 px-2.5 py-1 rounded-full bg-[#202020] hover:bg-[#282828] border border-[#2b2b2b] text-[11px] text-slate-300 hover:text-white transition-all"
              title="Switch to detailed XY Cricket Match Portal"
            >
              <ArrowLeft className="w-3 h-3 text-[#ffde00]" />
              <span>Cricket Portal</span>
            </Link>
          </div>

          {/* Middle: Navigation Tabs with Icons (Horizontal scroll on medium screens) */}
          <nav className="hidden md:flex items-center gap-0.5 sm:gap-1 overflow-x-auto no-scrollbar py-1">
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeNavTab === tab.id;
              const isClickable = tab.clickable !== false;

              if (!isClickable) {
                return (
                  <div
                    key={tab.id}
                    className="flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-slate-500 opacity-60 cursor-default select-none pointer-events-none"
                    aria-disabled="true"
                    title={`${tab.label} (Coming Soon)`}
                  >
                    <Icon className="w-3.5 h-3.5 text-slate-500" />
                    <span>{tab.label}</span>
                  </div>
                );
              }

              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveNavTab(tab.id)}
                  className={`flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    isActive
                      ? 'text-[#ffde00] bg-[#222222] shadow-inner shadow-black/40 border-b-2 border-[#ffde00]'
                      : 'text-slate-300 hover:text-white hover:bg-[#1c1c1c]'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#ffde00]' : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                  {tab.count && (
                    <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-rose-600 text-white">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Tools: Search, Language, Auth / Wallet */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Search Button */}
            <button
              onClick={onOpenSearch}
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#202020] transition-colors"
              title="Search matches or games"
            >
              <Search className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {/* Language Dropdown */}
            <div className="relative">
              <button
                onClick={() => setLangDropdownOpen(!langDropdownOpen)}
                className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-bold text-slate-200 hover:bg-[#202020] transition-colors"
              >
                <span className="text-sm">🇬🇧</span>
                <span>{currentLang}</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {langDropdownOpen && (
                <div className="absolute right-0 mt-1 w-32 bg-[#1c1c1c] border border-[#2b2b2b] rounded-lg shadow-2xl py-1 z-50">
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => {
                        setCurrentLang(lang.code);
                        setLangDropdownOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs text-left text-slate-200 hover:bg-[#282828] hover:text-[#ffde00]"
                    >
                      <span>{lang.flag}</span>
                      <span>{lang.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Auth Buttons or Real-Time Wallet */}
            {isLoggedIn ? (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1c1c1c] border border-[#2b2b2b] rounded-lg">
                  <Wallet className="w-3.5 h-3.5 text-[#ffde00]" />
                  <span className="text-xs font-mono font-bold text-emerald-400">
                    ₹{walletBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#202020] border border-[#2f2f2f] text-xs font-bold text-slate-200"
                  title={`Logged in as ${typeof window !== 'undefined' ? (localStorage.getItem('playin_user_name') || 'User') : 'User'}`}
                >
                  <div className="w-5 h-5 rounded-full bg-[#ffde00] text-black font-black text-[10px] flex items-center justify-center">
                    {(typeof window !== 'undefined' ? (localStorage.getItem('playin_user_name') || 'U') : 'U').charAt(0).toUpperCase()}
                  </div>
                  <span className="hidden sm:inline max-w-[80px] truncate text-slate-200">
                    {typeof window !== 'undefined' ? (localStorage.getItem('playin_user_name') || 'User') : 'User'}
                  </span>
                  <button
                    onClick={() => {
                      if (typeof window !== 'undefined') {
                        localStorage.removeItem('playin_logged_in');
                        localStorage.removeItem('playin_user_name');
                        localStorage.removeItem('playin_user_role');
                        localStorage.setItem('playin_user_coins', '0');
                        localStorage.setItem('playin_wallet_balance', '0');
                        localStorage.setItem('roulette_balance', '0');
                        localStorage.setItem('probability_playground_balance', '0');
                        window.dispatchEvent(new CustomEvent('playin_balance_updated', { detail: 0 }));
                        window.dispatchEvent(new Event('playin_auth_changed'));
                      }
                    }}
                    className="ml-1 text-slate-400 hover:text-rose-400 p-0.5 rounded transition-colors"
                    title="Log out"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  onClick={onOpenLogin}
                  className="px-3 sm:px-4 py-1.5 rounded-md text-xs font-bold text-slate-200 hover:text-white bg-[#202020] hover:bg-[#282828] border border-[#2b2b2b] transition-all"
                >
                  Log in
                </button>
                <button
                  onClick={onOpenSignup}
                  className="px-3.5 sm:px-4 py-1.5 rounded-md text-xs font-black uppercase text-black bg-[#ffde00] hover:bg-[#ffe733] shadow-md shadow-[#ffde00]/20 transition-all active:scale-95"
                >
                  Sign up
                </button>
              </div>
            )}

          </div>

        </div>
      </div>
    </header>
  );
}
