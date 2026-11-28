import React, { useState } from 'react';
import { X, Lock, Phone, User, ShieldCheck, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { casinoAudio } from '../../utils/casinoAudio';
import { useGameStore } from '../../lib/shared/useGameStore';
import { useRouletteStore } from '../../lib/roulette/useRouletteStore';

export default function AuthModal({
  isOpen,
  onClose,
  initialMode = 'login', // 'login' | 'signup'
  mode: propMode,
  onSwitchMode,
  onSuccess,
  onSuccessLogin
}) {
  const [internalMode, setInternalMode] = useState(propMode || initialMode);
  const activeMode = propMode || internalMode;

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  if (!isOpen) return null;

  const handleModeChange = (newMode) => {
    setInternalMode(newMode);
    setErrorMessage('');
    setSuccessMessage('');
    if (onSwitchMode) onSwitchMode(newMode);
  };

  const handleSuccess = (userData) => {
    if (onSuccess) onSuccess(userData);
    if (onSuccessLogin) onSuccessLogin(userData);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const cleanUser = identifier.trim();
    const cleanPass = password.trim();

    if (!cleanUser) {
      setErrorMessage('Please enter your username or phone number');
      return;
    }
    if (!cleanPass) {
      setErrorMessage('Please enter your password');
      return;
    }

    setLoading(true);

    try {
      const endpoint = activeMode === 'signup' ? '/api/casino/auth/register' : '/api/casino/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: cleanUser, password: cleanPass })
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Authentication failed. Please check credentials.');
      }

      const userData = data.user;
      const userCoins = typeof userData.coins === 'number' ? userData.coins : 0;

      // Persist real account in localStorage
      localStorage.setItem('playin_logged_in', 'true');
      localStorage.setItem('playin_user_name', userData.userId);
      localStorage.setItem('playin_user_role', userData.role || 'USER');
      localStorage.setItem('playin_user_coins', String(userCoins));
      localStorage.setItem('playin_wallet_balance', String(userCoins));
      localStorage.setItem('roulette_balance', String(userCoins));
      localStorage.setItem('probability_playground_balance', String(userCoins));

      // Synchronize in-memory gaming stores
      useGameStore.getState().resetBalance(userCoins);
      useRouletteStore.getState().resetBalance(userCoins);

      // Fire global window events so all UI components update in real time
      window.dispatchEvent(new CustomEvent('playin_balance_updated', { detail: userCoins }));
      window.dispatchEvent(new Event('playin_auth_changed'));

      casinoAudio.playCasinoFanfare();

      if (activeMode === 'signup') {
        setSuccessMessage('Account created! Ask admin to allot coins to start playing.');
      } else {
        setSuccessMessage('Logged in successfully!');
      }

      setTimeout(() => {
        handleSuccess(userData);
        if (onClose) onClose();
      }, 700);

    } catch (err) {
      setErrorMessage(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-sm bg-[#161616] border border-[#2b2b2b] rounded-2xl p-6 shadow-2xl text-white">
        
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full bg-[#202020] text-slate-300 hover:text-white transition-colors cursor-pointer border border-[#2b2b2b]"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Brand Header */}
        <div className="text-center mb-5">
          <div className="inline-flex items-center font-black tracking-tighter text-2xl italic mb-1">
            <span className="text-[#ffde00]">XY</span>
            <span className="bg-[#ffde00] text-black px-1.5 py-0.5 ml-1 rounded-sm not-italic text-base">
              BET
            </span>
          </div>
          <p className="text-xs text-slate-400">
            {activeMode === 'login' ? 'Welcome back! Log in to your real-time account' : 'Register your player account'}
          </p>
        </div>

        {/* Tab switch (Login / Sign up) */}
        <div className="grid grid-cols-2 bg-[#121212] p-1 rounded-xl mb-4 text-xs font-bold">
          <button
            type="button"
            onClick={() => handleModeChange('login')}
            className={`py-2 rounded-lg transition-all cursor-pointer ${
              activeMode === 'login'
                ? 'bg-[#222222] text-[#ffde00] shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Log in
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('signup')}
            className={`py-2 rounded-lg transition-all cursor-pointer ${
              activeMode === 'signup'
                ? 'bg-[#222222] text-[#ffde00] shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Sign up
          </button>
        </div>

        {/* Feedback Messages */}
        {errorMessage && (
          <div className="mb-3 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-center gap-2 text-rose-400 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="mb-3 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2 text-emerald-400 text-xs">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Username or Phone
            </label>
            <div className="relative">
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full bg-[#1a1a1a] border border-[#2b2b2b] focus:border-[#ffde00] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none pl-9 font-medium placeholder-slate-600"
                placeholder="e.g. Player_One or 9876543210"
                required
              />
              <User className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Password
            </label>
            <div className="relative">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#1a1a1a] border border-[#2b2b2b] focus:border-[#ffde00] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none pl-9 font-mono placeholder-slate-600"
                placeholder="Password"
                required
              />
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#ffde00] hover:bg-yellow-400 text-black font-black uppercase text-xs tracking-wider transition-all shadow-md active:scale-[0.99] cursor-pointer mt-2 flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin text-black" />
            ) : (
              <span>{activeMode === 'login' ? 'Log in' : 'Create Account'}</span>
            )}
          </button>
        </form>

        <div className="mt-4 pt-3 border-t border-slate-800 text-center">
          <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>256-Bit SSL Encrypted Gaming Session</span>
          </div>
        </div>

      </div>
    </div>
  );
}
