'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  RefreshCw,
  Copy,
  Check,
  Download,
  Search,
  Database,
  Key,
  Clock,
  Activity,
  Layers,
  Code2,
  FileJson,
  Table,
  BookOpen,
  Info,
  ShieldCheck,
  AlertTriangle,
  Radio,
  ExternalLink,
  ChevronRight,
  Eye,
} from 'lucide-react';

interface Telemetry {
  payloadBytes: number;
  payloadSizeFormatted: string;
  totalItems: number;
  hitsToday: number | null;
  hitsLimit: number | null;
  remHits: number | null;
  serverTimestamp: number | null;
}

interface RawDataApiResponse {
  success: boolean;
  endpoint: string;
  targetUrl: string;
  statusCode: number;
  responseTimeMs: number;
  isLiveFromApi: boolean;
  source: string;
  fetchError: string | null;
  fetchedAt: string;
  keysPool: Array<{ index: number; masked: string; isDefault: boolean }>;
  activeKeyMasked: string;
  telemetry: Telemetry;
  rawFieldsDetected: string[];
  normalizedPreview?: any;
  rawResponse: any;
  payload?: any;
}

// Field definitions for CricAPI to make raw data 100% understandable
const FIELD_DEFINITIONS: Record<
  string,
  { name: string; type: string; description: string; example: string; mapsTo: string }
> = {
  id: {
    name: 'Match ID',
    type: 'string (UUID/slug)',
    description: 'Unique identifier for the cricket match assigned by CricAPI.',
    example: '"c28bfd05-81dd-46d6-9873-b094df319ef3"',
    mapsTo: 'Match.id (used for routing to /match/[id])',
  },
  name: {
    name: 'Full Match Title',
    type: 'string',
    description: 'Full official title of the match with teams, format, and series title.',
    example: '"Australia Women vs Bangladesh Women, 3rd ODI"',
    mapsTo: 'Match.title & seriesName',
  },
  t1: {
    name: 'Team 1 (Name + Code)',
    type: 'string',
    description: 'Team 1 name with uppercase short code in square brackets.',
    example: '"India [IND]"',
    mapsTo: 'Match.teamA.name & teamA.code ("IND")',
  },
  t2: {
    name: 'Team 2 (Name + Code)',
    type: 'string',
    description: 'Team 2 name with uppercase short code in square brackets.',
    example: '"Pakistan [PAK]"',
    mapsTo: 'Match.teamB.name & teamB.code ("PAK")',
  },
  t1s: {
    name: 'Team 1 Score Summary',
    type: 'string',
    description: 'Runs, wickets, and overs for Team 1 in active or completed innings.',
    example: '"184/4 (20 ov)"',
    mapsTo: 'Match.teamAScore (runs: 184, wickets: 4, overs: 20)',
  },
  t2s: {
    name: 'Team 2 Score Summary',
    type: 'string',
    description: 'Runs, wickets, and overs for Team 2 in active or completed innings.',
    example: '"142/5 (17.0 ov)"',
    mapsTo: 'Match.teamBScore (runs: 142, wickets: 5, overs: 17.0)',
  },
  ms: {
    name: 'Match State (Short Code)',
    type: 'string enum',
    description: '"live" (in play), "fixture" (upcoming / not started), "result" (completed).',
    example: '"live" | "fixture" | "result"',
    mapsTo: 'Match.status ("live" | "upcoming" | "completed")',
  },
  matchType: {
    name: 'Match Format',
    type: 'string',
    description: 'Format of the match: "t20", "odi", "test", "t10", "hundred".',
    example: '"t20"',
    mapsTo: 'Match.format ("T20" | "ODI" | "TEST")',
  },
  status: {
    name: 'Live Match Status Text',
    type: 'string',
    description: 'Official match situation commentary or winning margin.',
    example: '"Pakistan need 43 runs in 18 balls" or "Australia won by 8 wkts"',
    mapsTo: 'Match.statusText (prominently displayed on match cards)',
  },
  series: {
    name: 'Series / Tournament',
    type: 'string',
    description: 'Tournament or bilateral tour under which the match takes place.',
    example: '"Asia Cup Super 4 2026"',
    mapsTo: 'Match.seriesName (groups cards in series accordions)',
  },
  t1img: {
    name: 'Team 1 Logo URL',
    type: 'string (URL)',
    description: 'CDN webp or png flag/emblem for Team 1.',
    example: '"https://g.cricapi.com/iapi/india.png"',
    mapsTo: 'Match.teamA.logoUrl',
  },
  t2img: {
    name: 'Team 2 Logo URL',
    type: 'string (URL)',
    description: 'CDN webp or png flag/emblem for Team 2.',
    example: '"https://g.cricapi.com/iapi/pakistan.png"',
    mapsTo: 'Match.teamB.logoUrl',
  },
  dateTimeGMT: {
    name: 'Scheduled Start Time (GMT)',
    type: 'string (ISO 8601)',
    description: 'Greenwich Mean Time when the match starts.',
    example: '"2026-10-14T14:00:00"',
    mapsTo: 'Match.startTime (converted to local browser time)',
  },
  venue: {
    name: 'Stadium / Ground Venue',
    type: 'string',
    description: 'Ground name and host city where the game is being played.',
    example: '"Dubai International Cricket Stadium, Dubai"',
    mapsTo: 'Match.venue & city',
  },
  scorecard: {
    name: 'Detailed Scorecard',
    type: 'array of innings',
    description: 'Full batsman runs, balls, 4s, 6s, SR, and bowler overs, maidens, wickets, econ.',
    example: '[{ inning: "India Inning 1", batting: [...], bowling: [...] }]',
    mapsTo: 'MatchDetailData.innings & scorecard table',
  },
};

export default function RawDataPage() {
  const [activeEndpoint, setActiveEndpoint] = useState<'cricScore' | 'currentMatches' | 'match_scorecard' | 'app_matches'>('cricScore');
  const [activeView, setActiveView] = useState<'cards' | 'json' | 'dictionary' | 'normalized'>('json');
  const [matchIdInput, setMatchIdInput] = useState<string>('ind-vs-pak-4th-t20i-2026');
  const [customKey, setCustomKey] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<RawDataApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Fetch raw data from our server API
  const fetchRawData = useCallback(
    async (isManualRefresh = false) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          endpoint: activeEndpoint,
        });
        if (activeEndpoint === 'match_scorecard' && matchIdInput) {
          params.set('matchId', matchIdInput.trim());
        }
        if (customKey.trim()) {
          params.set('key', customKey.trim());
        }
        if (isManualRefresh) {
          params.set('forceRefresh', 'true');
        }

        const res = await fetch(`/api/matches/raw?${params.toString()}`, {
          cache: 'no-store',
        });
        if (!res.ok) {
          throw new Error(`Server returned HTTP ${res.status}: ${res.statusText}`);
        }
        const json: RawDataApiResponse = await res.json();
        setData(json);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch raw API data');
      } finally {
        setLoading(false);
      }
    },
    [activeEndpoint, matchIdInput, customKey]
  );

  useEffect(() => {
    fetchRawData(false);
  }, [fetchRawData]);

  // Copy full JSON to clipboard
  const handleCopyJson = () => {
    if (!data) return;
    const content = JSON.stringify(data.rawResponse || data.payload, null, 2);
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Copy single match item JSON
  const handleCopyItem = (item: any, idx: number) => {
    navigator.clipboard.writeText(JSON.stringify(item, null, 2));
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  // Download JSON file
  const handleDownloadJson = () => {
    if (!data) return;
    const payload = data.rawResponse || data.payload;
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cricapi-raw-${activeEndpoint}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Formatted JSON string with search filtering
  const rawJsonFormatted = useMemo(() => {
    if (!data) return '';
    const payload = data.rawResponse || data.payload;
    return JSON.stringify(payload, null, 2);
  }, [data]);

  // Filtered raw items for Card View
  const itemsList: any[] = useMemo(() => {
    if (!data) return [];
    const sourceData = data.rawResponse?.data || data.payload?.matches || [];
    if (!Array.isArray(sourceData)) {
      return data.rawResponse?.data ? [data.rawResponse.data] : [];
    }
    if (!searchQuery.trim()) return sourceData;

    const q = searchQuery.toLowerCase();
    return sourceData.filter((item) => {
      const str = JSON.stringify(item).toLowerCase();
      return str.includes(q);
    });
  }, [data, searchQuery]);

  return (
    <div className="min-h-screen bg-[#07080a] text-neutral-100 selection:bg-amber-500/30 selection:text-amber-200">
      {/* 1. TOP STATUS & NAVIGATION BAR */}
      <header className="sticky top-0 z-40 bg-[#0c0d12]/95 backdrop-blur-md border-b border-amber-500/20 px-4 sm:px-8 py-3.5 shadow-xl">
        <div className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Left: Back Link & Breadcrumb */}
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-900 border border-neutral-700/80 hover:border-amber-400 text-xs font-bold text-neutral-300 hover:text-white transition-all shadow-sm active:scale-95"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Matches</span>
            </Link>

            <div className="h-5 w-px bg-neutral-800 hidden sm:block" />

            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-amber-500 to-yellow-300 flex items-center justify-center text-black font-black shadow-md shadow-amber-500/20">
                <Database className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-sm sm:text-base font-black tracking-tight text-white">
                    Cricket API Raw Data Inspector
                  </h1>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    Live Telemetry
                  </span>
                </div>
                <p className="text-[11px] text-neutral-400">
                  Exact, unfiltered payloads incoming from CricAPI (<code className="text-amber-400/90 font-mono">api.cricapi.com</code>)
                </p>
              </div>
            </div>
          </div>

          {/* Right: Quick Action Buttons */}
          <div className="flex items-center gap-2">
            {/* Copy JSON */}
            <button
              onClick={handleCopyJson}
              disabled={!data || loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-amber-400/60 text-xs font-bold text-neutral-200 transition-all active:scale-95 disabled:opacity-50"
              title="Copy entire raw JSON payload to clipboard"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-amber-400" />
                  <span>Copy JSON</span>
                </>
              )}
            </button>

            {/* Download JSON */}
            <button
              onClick={handleDownloadJson}
              disabled={!data || loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-amber-400/60 text-xs font-bold text-neutral-200 transition-all active:scale-95 disabled:opacity-50"
              title="Download raw JSON as a .json file"
            >
              <Download className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Download</span>
            </button>

            {/* Fetch Fresh Button */}
            <button
              onClick={() => fetchRawData(true)}
              disabled={loading}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-neutral-950 font-black text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all shadow-md shadow-amber-500/20 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Fetching...' : 'Fetch Fresh'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. MAIN CONTAINER */}
      <main className="max-w-[1400px] mx-auto px-4 sm:px-8 py-6 space-y-6">
        {/* TELEMETRY STATS BANNER */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* 1. Feed Status */}
          <div className="p-3.5 rounded-2xl bg-neutral-900/90 border border-neutral-800 shadow-sm flex flex-col justify-between">
            <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">
              API Status
            </span>
            <div className="flex items-center gap-2 mt-1">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  data?.isLiveFromApi ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-amber-400 shadow-[0_0_8px_#fbbf24]'
                }`}
              />
              <span className="text-sm font-black text-white">
                {data?.isLiveFromApi ? '200 OK (Live)' : 'Reference Cache'}
              </span>
            </div>
            <span className="text-[10px] text-neutral-400 mt-0.5 truncate">
              {data?.isLiveFromApi ? 'Real-time CricAPI' : 'Safe Offline Snapshot'}
            </span>
          </div>

          {/* 2. Response Time */}
          <div className="p-3.5 rounded-2xl bg-neutral-900/90 border border-neutral-800 shadow-sm flex flex-col justify-between">
            <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">
              Response Latency
            </span>
            <div className="flex items-center gap-1.5 mt-1">
              <Activity className="w-4 h-4 text-amber-400" />
              <span className="text-base font-black text-white">
                {data?.responseTimeMs ?? 0}
                <span className="text-xs font-semibold text-neutral-400 ml-0.5">ms</span>
              </span>
            </div>
            <span className="text-[10px] text-neutral-400 mt-0.5">HTTP fetch duration</span>
          </div>

          {/* 3. Payload Size */}
          <div className="p-3.5 rounded-2xl bg-neutral-900/90 border border-neutral-800 shadow-sm flex flex-col justify-between">
            <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">
              Payload Size
            </span>
            <div className="flex items-center gap-1.5 mt-1">
              <FileJson className="w-4 h-4 text-blue-400" />
              <span className="text-base font-black text-white">
                {data?.telemetry?.payloadSizeFormatted ?? '0 KB'}
              </span>
            </div>
            <span className="text-[10px] text-neutral-400 mt-0.5">
              {data?.telemetry?.payloadBytes?.toLocaleString() ?? 0} bytes
            </span>
          </div>

          {/* 4. Total Matches */}
          <div className="p-3.5 rounded-2xl bg-neutral-900/90 border border-neutral-800 shadow-sm flex flex-col justify-between">
            <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">
              Matches Count
            </span>
            <div className="flex items-center gap-1.5 mt-1">
              <Layers className="w-4 h-4 text-purple-400" />
              <span className="text-base font-black text-white">
                {data?.telemetry?.totalItems ?? 0}
                <span className="text-xs font-semibold text-neutral-400 ml-1">fixtures</span>
              </span>
            </div>
            <span className="text-[10px] text-neutral-400 mt-0.5">In raw data array</span>
          </div>

          {/* 5. Key Quota Today */}
          <div className="p-3.5 rounded-2xl bg-neutral-900/90 border border-neutral-800 shadow-sm flex flex-col justify-between">
            <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">
              API Quota Used
            </span>
            <div className="flex items-center gap-1.5 mt-1">
              <Clock className="w-4 h-4 text-amber-400" />
              <span className="text-base font-black text-white">
                {data?.telemetry?.hitsToday ?? 0}
                <span className="text-xs font-semibold text-neutral-400 ml-1">
                  / {data?.telemetry?.hitsLimit ?? 100}
                </span>
              </span>
            </div>
            <span className="text-[10px] text-emerald-400 mt-0.5 font-semibold">
              {data?.telemetry?.remHits ?? (100 - (data?.telemetry?.hitsToday || 0))} remaining
            </span>
          </div>

          {/* 6. Active API Key */}
          <div className="p-3.5 rounded-2xl bg-neutral-900/90 border border-neutral-800 shadow-sm flex flex-col justify-between">
            <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">
              Active Key Mask
            </span>
            <div className="flex items-center gap-1.5 mt-1">
              <Key className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="text-xs font-mono font-bold text-amber-300 truncate">
                {data?.activeKeyMasked ?? 'f35f••••0e3d'}
              </span>
            </div>
            <span className="text-[10px] text-neutral-400 mt-0.5">From 3-key rotation pool</span>
          </div>
        </section>

        {/* ENDPOINT SELECTOR TABS & URL DISPLAY */}
        <section className="p-4 sm:p-5 rounded-3xl bg-neutral-900/70 border border-neutral-800 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Endpoint Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {/* Tab 1: cricScore */}
              <button
                onClick={() => setActiveEndpoint('cricScore')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-black transition-all shrink-0 cursor-pointer ${
                  activeEndpoint === 'cricScore'
                    ? 'bg-amber-400 text-neutral-950 shadow-md shadow-amber-400/25 ring-1 ring-amber-300'
                    : 'bg-neutral-950/80 hover:bg-neutral-800 text-neutral-300 border border-neutral-800'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                <span>/v1/cricScore</span>
                <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-black/20 text-current">
                  Primary Live
                </span>
              </button>

              {/* Tab 2: currentMatches */}
              <button
                onClick={() => setActiveEndpoint('currentMatches')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-black transition-all shrink-0 cursor-pointer ${
                  activeEndpoint === 'currentMatches'
                    ? 'bg-amber-400 text-neutral-950 shadow-md shadow-amber-400/25 ring-1 ring-amber-300'
                    : 'bg-neutral-950/80 hover:bg-neutral-800 text-neutral-300 border border-neutral-800'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>/v1/currentMatches</span>
                <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-black/20 text-current">
                  All Fixtures
                </span>
              </button>

              {/* Tab 3: match_scorecard */}
              <button
                onClick={() => setActiveEndpoint('match_scorecard')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-black transition-all shrink-0 cursor-pointer ${
                  activeEndpoint === 'match_scorecard'
                    ? 'bg-amber-400 text-neutral-950 shadow-md shadow-amber-400/25 ring-1 ring-amber-300'
                    : 'bg-neutral-950/80 hover:bg-neutral-800 text-neutral-300 border border-neutral-800'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>/v1/match_scorecard</span>
                <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-black/20 text-current">
                  Ball-by-Ball
                </span>
              </button>

              {/* Tab 4: app_matches */}
              <button
                onClick={() => setActiveEndpoint('app_matches')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-black transition-all shrink-0 cursor-pointer ${
                  activeEndpoint === 'app_matches'
                    ? 'bg-amber-400 text-neutral-950 shadow-md shadow-amber-400/25 ring-1 ring-amber-300'
                    : 'bg-neutral-950/80 hover:bg-neutral-800 text-neutral-300 border border-neutral-800'
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>/api/matches/today</span>
                <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-black/20 text-current">
                  App Normalized
                </span>
              </button>
            </div>

            {/* Custom CricAPI Key Tester */}
            <div className="flex items-center gap-2 max-w-sm w-full">
              <input
                type="text"
                placeholder="Test custom CricAPI key..."
                value={customKey}
                onChange={(e) => setCustomKey(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl bg-neutral-950 border border-neutral-700 text-xs text-white placeholder:text-neutral-500 font-mono focus:outline-none focus:border-amber-400"
              />
              <button
                onClick={() => fetchRawData(true)}
                className="px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-bold text-amber-300 shrink-0 border border-neutral-700"
              >
                Test Key
              </button>
            </div>
          </div>

          {/* Scorecard ID input if match_scorecard endpoint is active */}
          {activeEndpoint === 'match_scorecard' && (
            <div className="p-3 rounded-2xl bg-neutral-950/80 border border-amber-500/30 flex flex-wrap items-center gap-3 text-xs">
              <span className="font-bold text-amber-300">Match ID for Scorecard:</span>
              <input
                type="text"
                value={matchIdInput}
                onChange={(e) => setMatchIdInput(e.target.value)}
                placeholder="Enter Match ID (e.g. c28bfd05-81dd-46d6-9873-b094df319ef3)"
                className="flex-1 min-w-[260px] px-3 py-1.5 rounded-xl bg-neutral-900 border border-neutral-700 text-white font-mono text-xs focus:outline-none focus:border-amber-400"
              />
              <button
                onClick={() => fetchRawData(true)}
                className="px-3 py-1.5 rounded-xl bg-amber-400 text-neutral-950 font-black text-xs hover:brightness-110 active:scale-95"
              >
                Load Scorecard
              </button>
            </div>
          )}

          {/* Active URL & Endpoint Description Pill */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-black/60 border border-neutral-800 font-mono text-xs text-neutral-300">
            <div className="flex items-center gap-2 truncate">
              <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-400 font-bold uppercase text-[10px]">
                GET
              </span>
              <span className="text-amber-300/90 truncate">{data?.targetUrl || 'https://api.cricapi.com/v1/...'}</span>
            </div>
            <span className="text-[11px] text-neutral-400 font-sans">
              Last fetched: {data?.fetchedAt ? new Date(data.fetchedAt).toLocaleTimeString() : 'Just now'}
            </span>
          </div>
        </section>

        {/* 3. VIEW MODE CONTROLS & SEARCH */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-800 pb-4">
          {/* View Toggles */}
          <div className="flex items-center gap-2">
            {/* View Mode 1: JSON Viewer */}
            <button
              onClick={() => setActiveView('json')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeView === 'json'
                  ? 'bg-neutral-800 text-amber-300 border border-amber-400/50 shadow-sm'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <FileJson className="w-4 h-4" />
              <span>Full Raw JSON</span>
            </button>

            {/* View Mode 2: Card Breakdown */}
            <button
              onClick={() => setActiveView('cards')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeView === 'cards'
                  ? 'bg-neutral-800 text-amber-300 border border-amber-400/50 shadow-sm'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Table className="w-4 h-4" />
              <span>Match Cards ({itemsList.length})</span>
            </button>

            {/* View Mode 3: Field Dictionary */}
            <button
              onClick={() => setActiveView('dictionary')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeView === 'dictionary'
                  ? 'bg-neutral-800 text-amber-300 border border-amber-400/50 shadow-sm'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Field Dictionary & Mapping</span>
            </button>

            {/* View Mode 4: App Normalized Preview */}
            {data?.normalizedPreview && (
              <button
                onClick={() => setActiveView('normalized')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeView === 'normalized'
                    ? 'bg-neutral-800 text-amber-300 border border-amber-400/50 shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>Normalized Preview</span>
              </button>
            )}
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search in raw data (e.g. India, t1s, live)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-neutral-900 border border-neutral-700/80 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-amber-400"
            />
          </div>
        </section>

        {/* 4. MAIN DATA VIEWPORT */}
        {loading ? (
          <div className="min-h-[400px] flex flex-col items-center justify-center p-12 bg-neutral-950 rounded-3xl border border-neutral-800 space-y-3">
            <div className="w-10 h-10 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
            <p className="text-sm font-bold text-amber-300 uppercase tracking-widest">
              Connecting to Cricket API stream...
            </p>
            <span className="text-xs text-neutral-500">Querying {activeEndpoint} from CricAPI</span>
          </div>
        ) : error ? (
          <div className="p-6 rounded-3xl bg-red-950/30 border border-red-500/50 text-red-200 space-y-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-400" />
              <h3 className="text-sm font-bold">Error loading raw API data</h3>
            </div>
            <p className="text-xs text-red-300/80">{error}</p>
            <button
              onClick={() => fetchRawData(true)}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-all"
            >
              Retry Live Request
            </button>
          </div>
        ) : activeView === 'json' ? (
          /* VIEW 1: FULL SYNTAX-HIGHLIGHTED RAW JSON */
          <div className="relative rounded-3xl bg-[#050608] border border-neutral-800 shadow-2xl overflow-hidden">
            {/* Top Bar of Code Window */}
            <div className="px-4 py-3 bg-[#0d0e12] border-b border-neutral-800 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-mono text-neutral-400">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500/80 inline-block" />
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80 inline-block" />
                <span className="w-2.5 h-2.5 rounded-full bg-green-500/80 inline-block" />
                <span className="ml-2 font-bold text-neutral-300">
                  {activeEndpoint}.json
                </span>
                <span className="text-neutral-500">
                  ({rawJsonFormatted.split('\n').length} lines)
                </span>
              </div>
              <button
                onClick={handleCopyJson}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            {/* Code Content */}
            <pre className="p-4 sm:p-6 text-xs sm:text-sm font-mono overflow-x-auto max-h-[700px] leading-relaxed select-text text-neutral-200 whitespace-pre">
              <code>{rawJsonFormatted}</code>
            </pre>
          </div>
        ) : activeView === 'cards' ? (
          /* VIEW 2: INTERACTIVE MATCH CARDS WITH RAW FIELD ROWS */
          <div className="space-y-4">
            {itemsList.length === 0 ? (
              <div className="p-8 text-center bg-neutral-950 rounded-3xl border border-neutral-800 text-neutral-400 text-xs">
                No matching fixture items found for query &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              itemsList.map((matchItem, idx) => (
                <div
                  key={matchItem.id || idx}
                  className="rounded-3xl bg-neutral-900/80 border border-neutral-800 hover:border-amber-500/40 transition-all p-4 sm:p-5 space-y-4"
                >
                  {/* Card Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800 pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-amber-400/20 text-amber-400 font-mono text-xs font-black flex items-center justify-center">
                        #{idx + 1}
                      </span>
                      <div>
                        <h3 className="text-sm font-black text-white">
                          {matchItem.name || `${matchItem.t1 || 'Team 1'} vs ${matchItem.t2 || 'Team 2'}`}
                        </h3>
                        <span className="text-[11px] font-mono text-neutral-400">
                          ID: {matchItem.id}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {matchItem.ms && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                            matchItem.ms === 'live'
                              ? 'bg-red-950 border border-red-500/50 text-red-400 animate-pulse'
                              : matchItem.ms === 'result'
                              ? 'bg-emerald-950 border border-emerald-500/50 text-emerald-400'
                              : 'bg-neutral-800 text-neutral-300'
                          }`}
                        >
                          ms: {matchItem.ms}
                        </span>
                      )}
                      {matchItem.matchType && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-400/10 text-amber-300 border border-amber-400/30">
                          {matchItem.matchType}
                        </span>
                      )}
                      <button
                        onClick={() => handleCopyItem(matchItem, idx)}
                        className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-all"
                        title="Copy this match's raw JSON"
                      >
                        {copiedIndex === idx ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Raw Fields Key-Value Table */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {Object.entries(matchItem).map(([k, v]) => (
                      <div
                        key={k}
                        className="p-2.5 rounded-xl bg-black/50 border border-neutral-800/80 flex flex-col justify-between"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-mono font-bold text-amber-400/90">
                            {k}
                          </span>
                          <span className="text-[9px] uppercase font-semibold text-neutral-500">
                            {typeof v}
                          </span>
                        </div>
                        <div className="mt-1 font-mono text-xs text-neutral-200 break-all select-text">
                          {typeof v === 'object' ? JSON.stringify(v) : String(v)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : activeView === 'dictionary' ? (
          /* VIEW 3: FIELD DICTIONARY & APPLICATION MAPPING */
          <div className="rounded-3xl bg-neutral-900/80 border border-neutral-800 p-5 space-y-4">
            <div className="border-b border-neutral-800 pb-3">
              <h2 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-amber-400" />
                <span>CricAPI Field Specification & Application Mapping</span>
              </h2>
              <p className="text-xs text-neutral-400 mt-1">
                Every field received from the cricket score API and how it is consumed by the LiveCricket frontend application.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-neutral-800 text-[11px] font-mono uppercase text-neutral-400 bg-neutral-950/60">
                    <th className="py-2.5 px-3">Field Key</th>
                    <th className="py-2.5 px-3">Name & Type</th>
                    <th className="py-2.5 px-3">Description</th>
                    <th className="py-2.5 px-3">Example Value</th>
                    <th className="py-2.5 px-3">App Destination</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/60 font-mono text-neutral-200">
                  {Object.entries(FIELD_DEFINITIONS).map(([key, def]) => (
                    <tr key={key} className="hover:bg-neutral-850/50 transition-colors">
                      <td className="py-3 px-3 font-bold text-amber-300">
                        {key}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-sans font-semibold text-white">{def.name}</div>
                        <div className="text-[10px] text-neutral-500">{def.type}</div>
                      </td>
                      <td className="py-3 px-3 font-sans text-neutral-300 max-w-xs">
                        {def.description}
                      </td>
                      <td className="py-3 px-3 text-neutral-400 max-w-xs break-all">
                        {def.example}
                      </td>
                      <td className="py-3 px-3 text-emerald-400 font-sans text-[11px]">
                        {def.mapsTo}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* VIEW 4: NORMALIZED PREVIEW (HOW APP STORES IT) */
          <div className="rounded-3xl bg-[#050608] border border-neutral-800 p-6 space-y-4">
            <div className="border-b border-neutral-800 pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-white">
                  Normalized Internal Match Representation
                </h3>
                <p className="text-xs text-neutral-400">
                  This is how <code className="text-amber-400 font-mono">normalizeCricScoreMatch()</code> parses the raw API payload for the cricket match cards.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-mono text-xs font-bold border border-emerald-500/40">
                Match Type Verified
              </span>
            </div>

            <pre className="text-xs sm:text-sm font-mono overflow-x-auto text-neutral-200 leading-relaxed">
              <code>{JSON.stringify(data?.normalizedPreview, null, 2)}</code>
            </pre>
          </div>
        )}
      </main>
    </div>
  );
}
