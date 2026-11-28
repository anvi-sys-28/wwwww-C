'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, ChevronDown, Coins, Loader2, Lock, RotateCcw, Ticket, Trash2, TrendingDown, TrendingUp, X, XCircle } from 'lucide-react';
import { fetchMyBets, fetchSessionUserId, syncCasinoBalance } from '@/lib/cricket/api';
import { useCricketBetStore, type SlipSelection } from '@/lib/cricket/useCricketBetStore';
import type { AcceptOddsChange, BetsResponse, PublicBet } from '@/lib/cricket/types';

const QUICK_STAKES = [100, 500, 1000, 5000];
const OPEN_BETS_POLL_MS = 20_000;

function returnsFor(sel: SlipSelection): number {
  const stake = Number(sel.stake) || 0;
  return Math.floor(stake * sel.odds);
}

function SelectionRow({ sel }: { sel: SlipSelection }) {
  const setStake = useCricketBetStore((s) => s.setStake);
  const removeSelection = useCricketBetStore((s) => s.removeSelection);
  const locked = sel.suspended || sel.closed;

  return (
    <div className={`relative rounded-lg border p-3 ${sel.error ? 'border-red-500/40 bg-red-500/[0.06]' : 'border-white/10 bg-white/[0.03]'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-xs font-black text-white">{sel.label}</div>
          <div className="truncate text-[11px] text-neutral-400">{sel.marketName}</div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span
            className={`flex items-center gap-0.5 text-sm font-black tabular-nums ${
              sel.oddsMove === 'up' ? 'text-emerald-300' : sel.oddsMove === 'down' ? 'text-red-300' : 'text-amber-300'
            }`}
          >
            {sel.oddsMove === 'up' && <TrendingUp className="h-3.5 w-3.5" aria-label="odds up" />}
            {sel.oddsMove === 'down' && <TrendingDown className="h-3.5 w-3.5" aria-label="odds down" />}
            {sel.odds.toFixed(2)}
          </span>
          <button
            type="button"
            onClick={() => removeSelection(sel.key)}
            className="rounded p-0.5 text-neutral-500 hover:bg-white/10 hover:text-white"
            aria-label={`Remove ${sel.label}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {locked ? (
        <div className="mt-2.5 flex items-center gap-1.5 rounded-md bg-neutral-800/80 px-2.5 py-2 text-[11px] font-bold text-neutral-300">
          <Lock className="h-3.5 w-3.5" aria-hidden />
          {sel.closed ? 'Market closed — remove this selection' : 'Suspended — you can place this when it reopens'}
        </div>
      ) : (
        <>
          <div className="mt-2.5 flex items-center gap-2">
            <label className="relative flex-1">
              <span className="sr-only">Stake for {sel.label}</span>
              <Coins className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-amber-400" aria-hidden />
              <input
                inputMode="numeric"
                placeholder="Stake"
                value={sel.stake}
                onChange={(e) => setStake(sel.key, e.target.value)}
                className="w-full rounded-md border border-white/15 bg-black/40 py-2 pl-8 pr-2 text-sm font-bold text-white placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
              />
            </label>
            <div className="w-24 text-right">
              <div className="text-[10px] text-neutral-400">Returns</div>
              <div className="text-sm font-black tabular-nums text-emerald-300">{returnsFor(sel).toLocaleString()}</div>
            </div>
          </div>
          <div className="mt-2 flex gap-1.5">
            {QUICK_STAKES.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setStake(sel.key, String((Number(sel.stake) || 0) + q))}
                className="flex-1 rounded border border-white/10 bg-white/[0.04] py-1 text-[11px] font-bold text-neutral-300 hover:border-amber-400/50 hover:text-white"
              >
                +{q >= 1000 ? `${q / 1000}k` : q}
              </button>
            ))}
          </div>
        </>
      )}
      {sel.error && <p className="mt-2 text-[11px] font-semibold text-red-300">{sel.error}</p>}
    </div>
  );
}

function BetStatusChip({ bet }: { bet: PublicBet }) {
  const styles: Record<PublicBet['status'], string> = {
    PENDING: 'bg-sky-500/15 text-sky-300',
    WON: 'bg-emerald-500/15 text-emerald-300',
    LOST: 'bg-red-500/15 text-red-300',
    VOID: 'bg-neutral-600/40 text-neutral-300',
  };
  const Icon = bet.status === 'WON' ? CheckCircle2 : bet.status === 'LOST' ? XCircle : bet.status === 'VOID' ? RotateCcw : Loader2;
  return (
    <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black ${styles[bet.status]}`}>
      <Icon className={`h-3 w-3 ${bet.status === 'PENDING' ? 'animate-spin [animation-duration:3s]' : ''}`} aria-hidden />
      {bet.status === 'PENDING' ? 'Open' : bet.status === 'VOID' ? 'Void' : bet.status === 'WON' ? 'Won' : 'Lost'}
    </span>
  );
}

function MyBetsList({ data, loading, error }: { data: BetsResponse | null; loading: boolean; error: string | null }) {
  if (loading && !data) {
    return (
      <div className="flex items-center justify-center py-10 text-neutral-400">
        <Loader2 className="h-5 w-5 animate-spin" aria-label="Loading bets" />
      </div>
    );
  }
  if (error && !data) return <p className="py-8 text-center text-xs text-red-300">{error}</p>;
  if (!data || data.bets.length === 0) {
    return <p className="py-10 text-center text-xs text-neutral-400">No bets on this match yet.</p>;
  }
  return (
    <ul className="space-y-2">
      {data.bets.map((b) => (
        <li key={b.id} className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-xs font-black text-white">
                {b.outcomeLabel} <span className="text-amber-300">@ {b.decimalOdds.toFixed(2)}</span>
              </div>
              <div className="truncate text-[11px] text-neutral-400">
                {b.marketName}
                {b.inPlay ? ' · in-play' : ''}
              </div>
            </div>
            <BetStatusChip bet={b} />
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px]">
            <span className="text-neutral-400">
              Stake <span className="font-bold text-white">{b.stake.toLocaleString()}</span>
            </span>
            <span className="text-neutral-400">
              {b.status === 'PENDING' ? 'To return ' : 'Returned '}
              <span className={`font-black ${b.status === 'LOST' ? 'text-neutral-500' : 'text-emerald-300'}`}>
                {(b.status === 'PENDING' ? b.potentialPayout : b.actualPayout).toLocaleString()}
              </span>
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

function OddsChangeSelect() {
  const mode = useCricketBetStore((s) => s.acceptOddsChange);
  const setMode = useCricketBetStore((s) => s.setAcceptOddsChange);
  return (
    <label className="flex items-center justify-between gap-2 text-[11px] text-neutral-400">
      <span>If odds change</span>
      <select
        value={mode}
        onChange={(e) => setMode(e.target.value as AcceptOddsChange)}
        className="rounded border border-white/15 bg-black/50 px-1.5 py-1 text-[11px] font-bold text-white focus:border-amber-400 focus:outline-none"
      >
        <option value="HIGHER">Accept higher odds</option>
        <option value="ANY">Accept any odds</option>
        <option value="NONE">Always ask me</option>
      </select>
    </label>
  );
}

export function Betslip({ matchId }: { matchId: string }) {
  const { selections, isOpen, view, placing, betsVersion, hydrate, setOpen, setView, setAllStakes, clear, placeAll } = useCricketBetStore();
  const [userId, setUserId] = useState<string | null>(null);
  const [bets, setBets] = useState<BetsResponse | null>(null);
  const [betsLoading, setBetsLoading] = useState(false);
  const [betsError, setBetsError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    hydrate();
    // Only a valid server session can bet; localStorage login flags are not enough.
    let cancelled = false;
    fetchSessionUserId().then((id) => {
      if (!cancelled) setUserId(id);
    });
    return () => {
      cancelled = true;
    };
  }, [hydrate]);

  const loadBets = useCallback(async () => {
    if (!userId) return;
    setBetsLoading(true);
    try {
      const res = await fetchMyBets({ matchId });
      setBets(res);
      setBetsError(null);
      syncCasinoBalance(res.balance);
    } catch (e: any) {
      setBetsError(e?.message || 'Could not load bets');
    } finally {
      setBetsLoading(false);
    }
  }, [userId, matchId]);

  useEffect(() => {
    loadBets();
  }, [loadBets, betsVersion]);

  // Safety net for settlement when the SSE stream is unavailable.
  const openCount = bets?.bets.filter((b) => b.status === 'PENDING').length ?? 0;
  useEffect(() => {
    if (openCount === 0) return;
    const t = setInterval(() => !document.hidden && loadBets(), OPEN_BETS_POLL_MS);
    return () => clearInterval(t);
  }, [openCount, loadBets]);

  const matchSelections = selections.filter((s) => s.matchId === matchId);
  const placeable = matchSelections.filter((s) => !s.suspended && !s.closed && Number(s.stake) > 0);
  const totalStake = placeable.reduce((acc, s) => acc + Number(s.stake), 0);
  const totalReturns = placeable.reduce((acc, s) => acc + returnsFor(s), 0);
  const balance = bets?.balance ?? null;
  const insufficient = balance !== null && totalStake > balance;

  const handlePlace = async () => {
    if (!userId) return;
    const { placed, failed } = await placeAll();
    if (placed.length) {
      setNotice(`${placed.length} bet${placed.length > 1 ? 's' : ''} placed${failed ? `, ${failed} need attention` : ''}`);
      setTimeout(() => setNotice(null), 3500);
    }
  };

  const tabs = useMemo(
    () => [
      { id: 'slip' as const, label: 'Betslip', count: matchSelections.length },
      { id: 'mybets' as const, label: 'My Bets', count: openCount },
    ],
    [matchSelections.length, openCount]
  );

  const body = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between border-b border-white/10 px-3 pt-2">
        <div className="flex gap-4" role="tablist">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={view === t.id}
              onClick={() => setView(t.id)}
              className={`relative pb-2 text-xs font-black ${view === t.id ? 'text-white' : 'text-neutral-400 hover:text-neutral-200'}`}
            >
              {t.label}
              {t.count > 0 && (
                <span className="ml-1.5 rounded-full bg-amber-400 px-1.5 py-px text-[10px] font-black text-neutral-950">{t.count}</span>
              )}
              {view === t.id && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-amber-400" />}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="mb-2 rounded p-1 text-neutral-400 hover:bg-white/10 hover:text-white xl:hidden"
          aria-label="Close betslip"
        >
          <ChevronDown className="h-5 w-5" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {view === 'mybets' ? (
          userId ? (
            <MyBetsList data={bets} loading={betsLoading} error={betsError} />
          ) : (
            <LoginPrompt />
          )
        ) : matchSelections.length === 0 ? (
          <div className="py-10 text-center">
            <Ticket className="mx-auto h-8 w-8 text-neutral-600" aria-hidden />
            <p className="mt-2 text-xs text-neutral-400">Tap any odds to add a selection.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {matchSelections.map((s) => (
              <SelectionRow key={s.key} sel={s} />
            ))}
            {matchSelections.length > 1 && (
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setAllStakes(matchSelections[0].stake)}
                  className="text-[11px] font-bold text-amber-300 hover:text-amber-200"
                >
                  Same stake on all
                </button>
                <button type="button" onClick={clear} className="flex items-center gap-1 text-[11px] font-bold text-neutral-400 hover:text-red-300">
                  <Trash2 className="h-3.5 w-3.5" aria-hidden /> Clear
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {view === 'slip' && matchSelections.length > 0 && (
        <div className="space-y-2.5 border-t border-white/10 bg-black/30 p-3">
          <OddsChangeSelect />
          <div className="flex items-center justify-between text-xs">
            <span className="text-neutral-400">Total stake</span>
            <span className="font-black tabular-nums text-white">{totalStake.toLocaleString()}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-neutral-400">Potential returns</span>
            <span className="font-black tabular-nums text-emerald-300">{totalReturns.toLocaleString()}</span>
          </div>
          {balance !== null && (
            <div className={`flex items-center justify-between text-[11px] ${insufficient ? 'text-red-300' : 'text-neutral-500'}`}>
              <span>Balance</span>
              <span className="font-bold tabular-nums">{balance.toLocaleString()} coins</span>
            </div>
          )}
          {userId ? (
            <button
              type="button"
              onClick={handlePlace}
              disabled={placing || placeable.length === 0 || insufficient}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-500 py-2.5 text-sm font-black uppercase tracking-wide text-neutral-950 shadow-[0_0_14px_rgba(245,158,11,0.4)] transition-all hover:from-amber-300 hover:to-yellow-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {placing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              {placing
                ? 'Placing…'
                : insufficient
                ? 'Insufficient coins'
                : placeable.length > 1
                ? `Place ${placeable.length} bets`
                : 'Place bet'}
            </button>
          ) : (
            <LoginPrompt />
          )}
        </div>
      )}
      {notice && (
        <div role="status" className="border-t border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-center text-xs font-bold text-emerald-300">
          {notice}
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Wide screens: sticky right sidebar beside the centred match column */}
      <aside className="fixed right-4 top-[112px] z-30 hidden max-h-[calc(100vh-140px)] w-72 flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0c1421] shadow-2xl xl:flex">
        {body}
      </aside>

      {/* Narrow screens: floating trigger + bottom sheet */}
      <div className="xl:hidden">
        {!isOpen && (matchSelections.length > 0 || openCount > 0) && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="fixed inset-x-3 bottom-24 z-40 mx-auto flex max-w-2xl items-center justify-between rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2.5 text-neutral-950 shadow-[0_6px_24px_rgba(245,158,11,0.45)]"
          >
            <span className="flex items-center gap-2 text-xs font-black uppercase">
              <Ticket className="h-4 w-4" aria-hidden />
              {matchSelections.length > 0 ? `Betslip · ${matchSelections.length}` : `My bets · ${openCount} open`}
            </span>
            {totalStake > 0 && <span className="text-xs font-black tabular-nums">Returns {totalReturns.toLocaleString()}</span>}
          </button>
        )}
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-sm" onClick={() => setOpen(false)}>
            <div
              role="dialog"
              aria-label="Betslip"
              className="mx-auto flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-white/10 bg-[#0c1421] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {body}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function LoginPrompt() {
  return (
    <Link
      href="/login"
      className="block w-full rounded-lg border border-amber-400/50 py-2.5 text-center text-xs font-black uppercase tracking-wide text-amber-300 hover:bg-amber-400/10"
    >
      Log in to place bets
    </Link>
  );
}
