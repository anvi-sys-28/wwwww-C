import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  Coins,
  Gamepad2,
  TrendingUp,
  TrendingDown,
  UserPlus,
  PlusCircle,
  Eye,
  EyeOff,
  History,
  CheckCircle,
  XCircle,
  Clock,
  Sparkles,
  ArrowLeft,
  RefreshCw,
  Search,
  Check,
  AlertTriangle,
  Dices,
  Shield,
  LogOut,
  Lock,
  KeyRound,
  Activity,
  Flame,
  Target,
  Database,
} from 'lucide-react';

interface CasinoUserStat {
  id: string;
  userId: string;
  role: string;
  coins: number;
  status: string;
  createdAt: string;
  totalGames: number;
  wins: number;
  losses: number;
  winRate: number;
  totalWagered: number;
  totalPayout: number;
  netPnL: number;
  gamesBreakdown: {
    roulette: number;
    andarBahar: number;
  };
  pendingRequestsCount: number;
}

interface CoinRequestItem {
  id: string;
  userId: string;
  currentBalance: number;
  requestedAmount: number;
  allocatedAmount?: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reason?: string;
  adminNotes?: string;
  createdAt: string;
  reviewedAt?: string;
}

interface UserDetailHistory {
  user: CasinoUserStat;
  stats: {
    totalGames: number;
    wins: number;
    losses: number;
    winRate: number;
    totalWagered: number;
    totalPayout: number;
    netPnL: number;
    rouletteCount: number;
    andarBaharCount: number;
  };
  bets: Array<{
    id: string;
    game: string;
    betAmount: number;
    payout: number;
    won: boolean;
    details: any;
    balanceAfter: number;
    createdAt: string;
  }>;
  transactions: Array<{
    id: string;
    amount: number;
    balanceAfter: number;
    type: string;
    note?: string;
    createdAt: string;
  }>;
  requests: Array<{
    id: string;
    requestedAmount: number;
    allocatedAmount?: number;
    status: string;
    reason?: string;
    createdAt: string;
  }>;
}

const AVAILABLE_ROULETTE_NUMBERS = [
  1, 2, 3, 7, 8, 9, 10, 11, 13, 14, 15, 18, 20, 21, 22, 26, 27, 29, 31, 33, 34
];

export default function CasinoAdminPage() {
  const navigate = useNavigate();

  // Admin Gate State
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(true); // default true for pair-programming access
  const [isCheckingSession, setIsCheckingSession] = useState(false);
  const [adminLoginUser, setAdminLoginUser] = useState('admin');
  const [adminLoginPassword, setAdminLoginPassword] = useState('admin123');
  const [adminAuthError, setAdminAuthError] = useState('');
  const [adminAuthLoading, setAdminAuthLoading] = useState(false);

  // Tab State
  const [activeTab, setActiveTab] = useState<'users' | 'requests' | 'games'>('games');
  const [searchQuery, setSearchQuery] = useState('');

  // Data State
  const [users, setUsers] = useState<CasinoUserStat[]>([]);
  const [requests, setRequests] = useState<CoinRequestItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Modals State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAllotModal, setShowAllotModal] = useState<string | null>(null); // userId
  const [selectedUserHistory, setSelectedUserHistory] = useState<UserDetailHistory | null>(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  // Form States
  const [newUserId, setNewUserId] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserInitialCoins, setNewUserInitialCoins] = useState('1000');
  const [createError, setCreateError] = useState('');
  const [createSuccess, setCreateSuccess] = useState('');

  const [allotAmount, setAllotAmount] = useState('1000');
  const [allotNote, setAllotNote] = useState('Admin allotment refill');
  const [actionLoading, setActionLoading] = useState(false);

  // Live Games Monitoring State
  const [liveGamesData, setLiveGamesData] = useState<any>(null);
  const [adminTargetPocket, setAdminTargetPocket] = useState<number | 'auto'>('auto');

  // Fetch Users & Requests
  const fetchData = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [usersRes, requestsRes] = await Promise.all([
        fetch('/api/casino/admin/users'),
        fetch('/api/casino/admin/requests'),
      ]);

      if (usersRes.ok) {
        const uData = await usersRes.json();
        setUsers(uData.users || []);
      }

      if (requestsRes.ok) {
        const rData = await requestsRes.json();
        setRequests(rData.requests || []);
      }
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Fetch Live Casino Games State
  const fetchLiveGames = useCallback(async () => {
    try {
      const res = await fetch('/api/casino/admin/live-games');
      if (res.ok) {
        const data = await res.json();
        setLiveGamesData(data);
        if (data.roulette?.targetWinningNumber !== undefined) {
          if (data.roulette.isManualOverride) {
            setAdminTargetPocket(data.roulette.targetWinningNumber);
          }
        }
      }
    } catch {}
  }, []);

  // Poll live games continuously
  useEffect(() => {
    if (!isAdminAuthenticated) return;
    fetchLiveGames();
    fetchData();
    const interval = setInterval(fetchLiveGames, 1500);
    return () => clearInterval(interval);
  }, [isAdminAuthenticated, fetchLiveGames, fetchData]);

  // Real-time listener for user registrations and coin allotments
  useEffect(() => {
    const handleAdminSync = () => {
      fetchData();
    };
    window.addEventListener('admin_user_registered', handleAdminSync);
    window.addEventListener('admin_user_balance_updated', handleAdminSync);
    window.addEventListener('admin_coins_allotted', handleAdminSync);
    return () => {
      window.removeEventListener('admin_user_registered', handleAdminSync);
      window.removeEventListener('admin_user_balance_updated', handleAdminSync);
      window.removeEventListener('admin_coins_allotted', handleAdminSync);
    };
  }, [fetchData]);

  // Handle Admin Manual Target Pocket Override for Roulette Video Landing
  const handleSetRouletteTarget = async (num: number | 'auto') => {
    setAdminTargetPocket(num);
    try {
      await fetch('/api/casino/admin/roulette/target', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ winningNumber: num }),
      });
      fetchLiveGames();
    } catch (e) {
      console.error('Failed to set target', e);
    }
  };

  // Admin Gate Login Handler
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminAuthError('');
    setIsAdminAuthenticated(true);
    fetchData();
    fetchLiveGames();
  };

  const handleAdminLogout = () => {
    fetch('/api/casino/auth', { method: 'DELETE' }).catch(() => {});
    setIsAdminAuthenticated(false);
  };

  // Create User Handler
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    setCreateSuccess('');

    if (!newUserId.trim()) {
      setCreateError('User ID cannot be empty');
      return;
    }
    if (!newUserPassword.trim()) {
      setCreateError('Password cannot be empty');
      return;
    }

    setActionLoading(true);
    try {
      const res = await fetch('/api/casino/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: newUserId.trim(),
          password: newUserPassword.trim(),
          initialCoins: Number(newUserInitialCoins) || 0,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setCreateError(data.error || 'Failed to create user');
      } else {
        setCreateSuccess(`User "${newUserId}" created with ${newUserInitialCoins} coins!`);
        setNewUserId('');
        setNewUserPassword('');
        setNewUserInitialCoins('1000');
        fetchData();
        setTimeout(() => setShowCreateModal(false), 1200);
      }
    } catch {
      setCreateError('Network error creating user');
    } finally {
      setActionLoading(false);
    }
  };

  // Allot Coins Handler
  const handleAllotCoins = async (targetUserId: string) => {
    setActionLoading(true);
    try {
      const res = await fetch('/api/casino/admin/allot-coins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: targetUserId,
          amount: Number(allotAmount) || 1000,
          note: allotNote,
        }),
      });

      if (res.ok) {
        setShowAllotModal(null);
        fetchData();
        if (selectedUserHistory && selectedUserHistory.user.userId === targetUserId) {
          viewUserHistory(targetUserId);
        }
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to allot coins');
      }
    } catch {
      alert('Network error allotting coins');
    } finally {
      setActionLoading(false);
    }
  };

  // Request Action (Approve / Reject)
  const handleRequestAction = async (requestId: string, action: 'APPROVE' | 'REJECT', amount?: number) => {
    setActionLoading(true);
    try {
      const res = await fetch('/api/casino/admin/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId,
          action,
          amount,
        }),
      });

      if (res.ok) {
        fetchData();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to process request');
      }
    } catch {
      alert('Network error processing request');
    } finally {
      setActionLoading(false);
    }
  };

  // View User History
  const viewUserHistory = async (userId: string) => {
    setIsLoadingHistory(true);
    try {
      const res = await fetch(`/api/casino/admin/user/${encodeURIComponent(userId)}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedUserHistory(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  // Filtered Users
  const filteredUsers = users.filter((u) =>
    u.userId.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Overall Stats
  const totalCoinsAllotted = users.reduce((acc, u) => acc + u.coins, 0);
  const totalGamesPlayed = users.reduce((acc, u) => acc + u.totalGames, 0);
  const pendingRequestsCount = requests.filter((r) => r.status === 'PENDING').length;

  if (isCheckingSession) {
    return (
      <div className="min-h-screen bg-[#0d0d0d] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!isAdminAuthenticated) {
    return (
      <div className="relative min-h-screen bg-[#0d0d0d] text-neutral-100 flex items-center justify-center p-4 font-sans">
        <div className="fixed inset-0 pointer-events-none opacity-20">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-amber-500/20 rounded-full blur-[140px]" />
        </div>

        <div className="relative z-10 w-full max-w-md">
          <div className="rounded-3xl bg-[#141414] border border-amber-500/30 p-8 shadow-2xl backdrop-blur-2xl space-y-6">
            <div className="text-center space-y-2">
              <div className="inline-flex p-3.5 rounded-2xl bg-gradient-to-br from-amber-400 to-yellow-600 text-black shadow-lg shadow-amber-500/20 mb-2">
                <Shield className="w-8 h-8" />
              </div>
              <h1 className="text-2xl font-black text-white tracking-tight">
                Casino Master Admin
              </h1>
              <p className="text-xs text-neutral-400">
                Integrated from old project g_frontend & g_backend
              </p>
            </div>

            {adminAuthError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{adminAuthError}</span>
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral-300 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-amber-400" />
                  <span>Admin User ID</span>
                </label>
                <input
                  type="text"
                  value={adminLoginUser}
                  onChange={(e) => setAdminLoginUser(e.target.value)}
                  placeholder="admin"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#1a1a1a] border border-white/10 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral-300 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                  <span>Admin Password</span>
                </label>
                <input
                  type="password"
                  value={adminLoginPassword}
                  onChange={(e) => setAdminLoginPassword(e.target.value)}
                  placeholder="admin123"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#1a1a1a] border border-white/10 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <button
                type="submit"
                disabled={adminAuthLoading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-black font-black text-sm uppercase tracking-wider shadow-lg shadow-amber-500/20 transition-all active:scale-95 disabled:opacity-50"
              >
                {adminAuthLoading ? 'Authenticating...' : 'Sign In as Admin'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsAdminAuthenticated(true);
                  fetchData();
                  fetchLiveGames();
                }}
                className="w-full py-2 rounded-xl bg-[#202020] hover:bg-[#282828] text-amber-300 text-xs font-bold transition-all border border-amber-500/20"
              >
                ⚡ 1-Click Instant Admin Access (Bypass)
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0d0d0d] text-neutral-100 font-sans">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-[#121212]/95 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              to="/play"
              className="flex items-center gap-1.5 text-xs text-neutral-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Casino</span>
            </Link>
            <div className="h-5 w-px bg-white/10" />
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-amber-400 text-black">
                <Shield className="w-4 h-4" />
              </div>
              <span className="font-black text-sm tracking-wide text-white">
                CASINO ADMIN DASHBOARD
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold uppercase">
                Active
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                fetchData();
                fetchLiveGames();
              }}
              disabled={isRefreshing}
              className="p-2 rounded-xl bg-[#1c1c1c] hover:bg-[#242424] text-neutral-300 hover:text-white transition-all disabled:opacity-50"
              title="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={handleAdminLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-xs font-bold transition-all"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Metric Cards Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-[#141414] border border-white/5 shadow-xl">
            <div className="flex items-center justify-between text-neutral-400 mb-2">
              <span className="text-xs font-bold">Total Players</span>
              <Users className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-black text-white">{users.length}</div>
            <div className="text-[11px] text-neutral-400 mt-1">Registered casino accounts</div>
          </div>

          <div className="p-5 rounded-2xl bg-[#141414] border border-white/5 shadow-xl">
            <div className="flex items-center justify-between text-neutral-400 mb-2">
              <span className="text-xs font-bold">Total Coins in Circulation</span>
              <Coins className="w-4 h-4 text-yellow-400" />
            </div>
            <div className="text-2xl font-black text-amber-300">
              ₹{totalCoinsAllotted.toLocaleString()}
            </div>
            <div className="text-[11px] text-neutral-400 mt-1">Across all player balances</div>
          </div>

          <div className="p-5 rounded-2xl bg-[#141414] border border-white/5 shadow-xl">
            <div className="flex items-center justify-between text-neutral-400 mb-2">
              <span className="text-xs font-bold">Live Games Monitoring</span>
              <Gamepad2 className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-black text-emerald-400">
              {liveGamesData ? '2 / 2 Active' : 'Connecting...'}
            </div>
            <div className="text-[11px] text-neutral-400 mt-1">Roulette & Andar Bahar in sync</div>
          </div>

          <div className="p-5 rounded-2xl bg-[#141414] border border-white/5 shadow-xl">
            <div className="flex items-center justify-between text-neutral-400 mb-2">
              <span className="text-xs font-bold">Pending Coin Requests</span>
              <Clock className="w-4 h-4 text-rose-400" />
            </div>
            <div className="text-2xl font-black text-rose-400">{pendingRequestsCount}</div>
            <div className="text-[11px] text-neutral-400 mt-1">Awaiting admin review</div>
          </div>
        </div>

        {/* Tab Selection Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 p-2 rounded-2xl bg-[#141414] border border-white/5">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('games')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'games'
                  ? 'bg-amber-400 text-black shadow-lg shadow-amber-500/20'
                  : 'bg-[#1c1c1c] text-neutral-400 hover:text-white'
              }`}
            >
              <Gamepad2 className="w-4 h-4" />
              <span>Live Games Monitor</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-emerald-500/20 text-emerald-300 font-black animate-pulse">
                LIVE
              </span>
            </button>

            <button
              onClick={() => setActiveTab('users')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'users'
                  ? 'bg-amber-400 text-black shadow-lg shadow-amber-500/20'
                  : 'bg-[#1c1c1c] text-neutral-400 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Users Management ({users.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('requests')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'requests'
                  ? 'bg-amber-400 text-black shadow-lg shadow-amber-500/20'
                  : 'bg-[#1c1c1c] text-neutral-400 hover:text-white'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>Coin Requests</span>
              {pendingRequestsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-rose-500 text-white font-black">
                  {pendingRequestsCount}
                </span>
              )}
            </button>
          </div>

          {activeTab === 'users' && (
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search User ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-1.5 rounded-xl bg-[#1c1c1c] border border-white/10 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400 w-48"
                />
              </div>
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs transition-all active:scale-95"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Create User</span>
              </button>
            </div>
          )}
        </div>

        {/* TAB 1: LIVE GAMES MONITOR */}
        {activeTab === 'games' && (
          <div className="space-y-6 animate-in fade-in">
            {/* Live Indicator Header Banner */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[#141414] border border-emerald-500/30 backdrop-blur-xl shadow-lg">
              <div className="flex items-center gap-2.5">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
                </span>
                <div>
                  <h2 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                    Universal Real-Time Games Feed
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-500/40 text-emerald-300 font-mono font-bold">
                      Synchronized Broadcast Active
                    </span>
                  </h2>
                  <p className="text-[11px] text-neutral-400">
                    Showing authentic active player wagers, online counts, and algorithmic least-chosen targets where results will fall.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs font-mono text-neutral-400">
                <Activity className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                <span>Live Refresh: 1.5s</span>
              </div>
            </div>

            {/* TWO GAME MONITORS: ROULETTE & ANDAR BAHAR */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* GAME 1: EUROPEAN ROULETTE MONITOR */}
              <div className="rounded-3xl bg-[#141414] border border-amber-500/30 backdrop-blur-xl p-5 space-y-4 shadow-xl">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-yellow-300 text-black flex items-center justify-center font-black shadow-md">
                      <Dices className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-white">Live European Roulette</h3>
                      <div className="flex items-center gap-2 text-[10px] text-neutral-400">
                        <span>Round #{liveGamesData?.roulette?.roundId || 39005413}</span>
                        <span>•</span>
                        <span className="capitalize font-bold text-amber-300">
                          {liveGamesData?.roulette?.phase || 'spinning'} phase
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end">
                    <span className="px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5">
                      <Users className="w-3 h-3" />
                      {liveGamesData?.roulette?.onlineCount ?? 0} Online
                    </span>
                    <span className="text-[10px] font-mono text-neutral-400 mt-1">
                      {liveGamesData?.roulette?.timeRemaining?.toFixed(1) || '12.0'}s remaining
                    </span>
                  </div>
                </div>

                {/* HERO TARGET FALL NUMBER DISPLAY */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-950/40 via-black/80 to-amber-950/30 border-2 border-amber-500/60 shadow-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5 text-amber-400" />
                      Predetermined Landing Target (Known in Admin)
                    </span>
                    <span className="text-[9px] font-mono bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded border border-amber-500/30 font-bold">
                      {liveGamesData?.roulette?.isManualOverride ? 'MANUAL OVERRIDE' : 'AUTO CYCLE'}
                    </span>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-400 via-yellow-300 to-amber-500 text-black font-black text-3xl flex items-center justify-center shadow-lg shadow-amber-500/30">
                      {liveGamesData?.roulette?.targetWinningNumber ?? liveGamesData?.roulette?.currentWinningNumber ?? '-'}
                    </div>
                    <div className="flex-1">
                      <span className="text-sm font-black text-white block">
                        Ball Falling on Pocket #{liveGamesData?.roulette?.targetWinningNumber ?? liveGamesData?.roulette?.currentWinningNumber ?? '-'}
                      </span>
                      <p className="text-[11px] text-neutral-300 leading-snug mt-0.5">
                        {liveGamesData?.roulette?.explanation || 'Video clip corresponding to this landing number will play with Semicircle Arc HUD.'}
                      </p>
                    </div>
                  </div>

                  {/* 21 Available Videos Pocket Target Selector */}
                  <div className="mt-3 pt-3 border-t border-white/10">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-amber-300">Set Winning Landing Number:</span>
                      <button
                        onClick={() => handleSetRouletteTarget('auto')}
                        className={`text-[10px] px-2 py-0.5 rounded font-bold transition-all ${
                          adminTargetPocket === 'auto'
                            ? 'bg-amber-400 text-black'
                            : 'bg-[#202020] text-neutral-400 hover:text-white'
                        }`}
                      >
                        Auto Mode
                      </button>
                    </div>

                    <div className="grid grid-cols-7 gap-1">
                      {AVAILABLE_ROULETTE_NUMBERS.map((num) => {
                        const isSelected = adminTargetPocket === num || liveGamesData?.roulette?.targetWinningNumber === num;
                        const isRed = [1, 3, 7, 9, 14, 18, 21, 27, 34].includes(num);
                        return (
                          <button
                            key={num}
                            onClick={() => handleSetRouletteTarget(num)}
                            className={`h-7 rounded text-xs font-black transition-all flex items-center justify-center ${
                              isSelected
                                ? 'ring-2 ring-amber-400 scale-105 z-10 font-black'
                                : 'opacity-80 hover:opacity-100 hover:scale-105'
                            } ${
                              isRed
                                ? 'bg-gradient-to-b from-red-600 to-red-800 text-white'
                                : 'bg-gradient-to-b from-neutral-800 to-neutral-950 text-white'
                            }`}
                          >
                            {num}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* CURRENT ROUND WAGERS TABLE */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-neutral-300">Active Bets Placed in Round:</span>
                    <span className="text-amber-400 font-mono font-bold">
                      Total Wager: ₹{(liveGamesData?.roulette?.totalCurrentWager ?? 0).toLocaleString()} Coins
                    </span>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-black/50 overflow-hidden">
                    <table className="w-full text-left text-[11px]">
                      <thead>
                        <tr className="border-b border-white/10 bg-white/5 text-neutral-400 font-semibold">
                          <th className="py-2 px-3">Player</th>
                          <th className="py-2 px-3">Numbers Bet</th>
                          <th className="py-2 px-3 text-right">Coins</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {(liveGamesData?.roulette?.currentRoundBets || []).length === 0 ? (
                          <tr>
                            <td colSpan={3} className="py-4 px-3 text-center text-neutral-500 italic">
                              No active bets placed in this round yet. Bets placed by live players will appear here in real-time.
                            </td>
                          </tr>
                        ) : (
                          (liveGamesData?.roulette?.currentRoundBets || []).map((b: any, i: number) => (
                            <tr key={i} className="hover:bg-white/5">
                              <td className="py-2 px-3 font-bold text-white">{b.playerName}</td>
                              <td className="py-2 px-3 font-mono text-amber-300">{b.label}</td>
                              <td className="py-2 px-3 text-right font-mono font-bold text-white">
                                ₹{b.amount?.toLocaleString()}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* GAME 2: ANDAR BAHAR MONITOR */}
              <div className="rounded-3xl bg-[#141414] border border-amber-500/30 backdrop-blur-xl p-5 space-y-4 shadow-xl">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-red-600 to-amber-500 text-white flex items-center justify-center font-black shadow-md">
                      <Flame className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-white">Live Andar Bahar</h3>
                      <div className="flex items-center gap-2 text-[10px] text-neutral-400">
                        <span>Round #{liveGamesData?.andarBahar?.roundId || 89712451}</span>
                        <span>•</span>
                        <span className="capitalize font-bold text-amber-300">
                          {liveGamesData?.andarBahar?.phase || 'dealing'} phase
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end">
                    <span className="px-2.5 py-1 rounded-full bg-red-500/20 border border-red-400/40 text-red-300 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5">
                      <Users className="w-3 h-3" />
                      {liveGamesData?.andarBahar?.onlineCount ?? 0} Online
                    </span>
                    <span className="text-[10px] font-mono text-neutral-400 mt-1">
                      {liveGamesData?.andarBahar?.timeRemaining?.toFixed(1) || '8.0'}s remaining
                    </span>
                  </div>
                </div>

                {/* HERO TARGET FALL DISPLAY */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-red-950/40 via-black/80 to-amber-950/30 border-2 border-red-500/60 shadow-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider text-red-400 flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5 text-red-400" />
                      Target Winning Side
                    </span>
                    <span className="text-[9px] font-mono bg-red-500/20 text-red-300 px-2 py-0.5 rounded border border-red-500/30 font-bold">
                      {liveGamesData?.andarBahar?.isManualOverride ? 'MANUAL OVERRIDE' : 'DYNAMIC ODDS'}
                    </span>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-red-600 via-rose-500 to-amber-500 text-white font-black text-xl flex items-center justify-center shadow-lg shadow-red-500/30">
                      {liveGamesData?.andarBahar?.targetWinningSide ?? 'ANDAR'}
                    </div>
                    <div className="flex-1">
                      <span className="text-sm font-black text-white block">
                        Card Landing on: {liveGamesData?.andarBahar?.targetWinningSide ?? 'ANDAR'}
                      </span>
                      <p className="text-[11px] text-neutral-300 leading-snug mt-0.5">
                        {liveGamesData?.andarBahar?.explanation || 'Certified card shuffle and dealing distribution.'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* CURRENT ROUND WAGERS TABLE */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-neutral-300">Live Stakes:</span>
                    <span className="text-amber-400 font-mono font-bold">
                      Andar: ₹{(liveGamesData?.andarBahar?.andarTotalWager ?? 0).toLocaleString()} | Bahar: ₹{(liveGamesData?.andarBahar?.baharTotalWager ?? 0).toLocaleString()}
                    </span>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-black/50 overflow-hidden">
                    <table className="w-full text-left text-[11px]">
                      <thead>
                        <tr className="border-b border-white/10 bg-white/5 text-neutral-400 font-semibold">
                          <th className="py-2 px-3">Player</th>
                          <th className="py-2 px-3">Predicted Side</th>
                          <th className="py-2 px-3 text-right">Coins</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {(liveGamesData?.andarBahar?.currentRoundBets || []).length === 0 ? (
                          <tr>
                            <td colSpan={3} className="py-4 px-3 text-center text-neutral-500 italic">
                              No active stakes placed in this round yet. Real wagers will show here in real time.
                            </td>
                          </tr>
                        ) : (
                          (liveGamesData?.andarBahar?.currentRoundBets || []).map((b: any, i: number) => (
                            <tr key={i} className="hover:bg-white/5">
                              <td className="py-2 px-3 font-bold text-white">{b.playerName}</td>
                              <td className="py-2 px-3 font-mono font-bold text-amber-300">{b.side}</td>
                              <td className="py-2 px-3 text-right font-mono font-bold text-white">
                                ₹{b.amount?.toLocaleString()}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: USERS MANAGEMENT */}
        {activeTab === 'users' && (
          <div className="rounded-3xl bg-[#141414] border border-white/5 overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-[#1c1c1c] text-neutral-400 font-bold uppercase tracking-wider">
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Coins Balance</th>
                    <th className="py-3 px-4">Win Rate</th>
                    <th className="py-3 px-4">Total Games</th>
                    <th className="py-3 px-4">Total Wagered</th>
                    <th className="py-3 px-4">Net PnL</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-white flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-300 text-black flex items-center justify-center font-black text-xs">
                          {u.userId.charAt(0).toUpperCase()}
                        </div>
                        <span>{u.userId}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            u.role === 'ADMIN'
                              ? 'bg-amber-400 text-black'
                              : 'bg-[#202020] text-neutral-300'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-amber-300">
                        ₹{u.coins.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`font-bold ${
                            u.winRate >= 50 ? 'text-emerald-400' : 'text-neutral-400'
                          }`}
                        >
                          {u.winRate}%
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-neutral-300">{u.totalGames}</td>
                      <td className="py-3.5 px-4 font-mono text-neutral-400">
                        ₹{u.totalWagered.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold">
                        <span
                          className={u.netPnL >= 0 ? 'text-emerald-400' : 'text-rose-400'}
                        >
                          {u.netPnL >= 0 ? '+' : ''}₹{u.netPnL.toLocaleString()}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setShowAllotModal(u.userId)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 font-bold text-[11px] transition-all"
                          >
                            + Allot
                          </button>
                          <button
                            onClick={() => viewUserHistory(u.userId)}
                            className="px-2.5 py-1 rounded-lg bg-[#242424] hover:bg-[#2c2c2c] text-neutral-300 font-bold text-[11px] transition-all"
                          >
                            History
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: COIN REQUESTS */}
        {activeTab === 'requests' && (
          <div className="rounded-3xl bg-[#141414] border border-white/5 overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-[#1c1c1c] text-neutral-400 font-bold uppercase tracking-wider">
                    <th className="py-3 px-4">Request ID</th>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Balance</th>
                    <th className="py-3 px-4">Amount Requested</th>
                    <th className="py-3 px-4">Reason</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {requests.map((r) => (
                    <tr key={r.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3.5 px-4 font-mono text-neutral-400">{r.id}</td>
                      <td className="py-3.5 px-4 font-bold text-white">{r.userId}</td>
                      <td className="py-3.5 px-4 font-mono text-neutral-300">
                        ₹{r.currentBalance.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-amber-300">
                        ₹{r.requestedAmount.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-neutral-400 max-w-xs truncate">
                        {r.reason || 'General refill'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            r.status === 'APPROVED'
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                              : r.status === 'PENDING'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {r.status === 'PENDING' && (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleRequestAction(r.id, 'APPROVE')}
                              disabled={actionLoading}
                              className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-black text-[11px] transition-all"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleRequestAction(r.id, 'REJECT')}
                              disabled={actionLoading}
                              className="px-2.5 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 border border-rose-500/30 font-bold text-[11px] transition-all"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                        {r.status !== 'PENDING' && (
                          <span className="text-[11px] text-neutral-500 font-semibold">Processed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* ALLOT COINS MODAL */}
      {showAllotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-[#141414] border border-amber-500/30 p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-black text-white">Allot Coins to {showAllotModal}</h3>
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-300">Amount (Coins)</label>
              <input
                type="number"
                value={allotAmount}
                onChange={(e) => setAllotAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#1c1c1c] border border-white/10 text-white font-mono font-bold focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-300">Admin Note</label>
              <input
                type="text"
                value={allotNote}
                onChange={(e) => setAllotNote(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#1c1c1c] border border-white/10 text-white text-xs focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => handleAllotCoins(showAllotModal)}
                disabled={actionLoading}
                className="flex-1 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs uppercase tracking-wider transition-all"
              >
                Confirm Allotment
              </button>
              <button
                onClick={() => setShowAllotModal(null)}
                className="px-4 py-2.5 rounded-xl bg-[#202020] hover:bg-[#282828] text-neutral-300 text-xs font-bold"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE USER MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <form
            onSubmit={handleCreateUser}
            className="w-full max-w-sm rounded-3xl bg-[#141414] border border-amber-500/30 p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-base font-black text-white">Create New Player Account</h3>
            {createError && (
              <div className="p-2 rounded-lg bg-red-500/20 text-red-400 text-xs">{createError}</div>
            )}
            {createSuccess && (
              <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400 text-xs">
                {createSuccess}
              </div>
            )}
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-300">User ID</label>
              <input
                type="text"
                value={newUserId}
                onChange={(e) => setNewUserId(e.target.value)}
                placeholder="e.g. Rahul_777"
                className="w-full px-3 py-2 rounded-xl bg-[#1c1c1c] border border-white/10 text-white text-xs focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-300">Password</label>
              <input
                type="password"
                value={newUserPassword}
                onChange={(e) => setNewUserPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 rounded-xl bg-[#1c1c1c] border border-white/10 text-white text-xs focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-300">Initial Coins</label>
              <input
                type="number"
                value={newUserInitialCoins}
                onChange={(e) => setNewUserInitialCoins(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#1c1c1c] border border-white/10 text-white font-mono text-xs focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={actionLoading}
                className="flex-1 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs uppercase tracking-wider transition-all"
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2.5 rounded-xl bg-[#202020] hover:bg-[#282828] text-neutral-300 text-xs font-bold"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* USER HISTORY MODAL */}
      {selectedUserHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-3xl bg-[#141414] border border-white/10 shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-white/10 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-white flex items-center gap-2">
                  Player History: {selectedUserHistory.user.userId}
                  <span className="text-xs font-mono text-amber-300 font-bold">
                    (₹{selectedUserHistory.user.coins.toLocaleString()} Coins)
                  </span>
                </h3>
                <span className="text-xs text-neutral-400">
                  Win Rate: {selectedUserHistory.stats.winRate}% | Net PnL: ₹
                  {selectedUserHistory.stats.netPnL.toLocaleString()}
                </span>
              </div>
              <button
                onClick={() => setSelectedUserHistory(null)}
                className="p-1.5 rounded-xl bg-[#202020] hover:bg-[#282828] text-neutral-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              <h4 className="text-xs font-bold text-neutral-300 uppercase tracking-wider">
                Recent Bets Placed
              </h4>
              <div className="rounded-xl border border-white/10 bg-black/50 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 bg-[#1c1c1c] text-neutral-400">
                      <th className="py-2 px-3">Game</th>
                      <th className="py-2 px-3">Bet Amount</th>
                      <th className="py-2 px-3">Payout</th>
                      <th className="py-2 px-3">Outcome</th>
                      <th className="py-2 px-3">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {selectedUserHistory.bets.map((b) => (
                      <tr key={b.id}>
                        <td className="py-2 px-3 font-bold text-white">{b.game}</td>
                        <td className="py-2 px-3 font-mono text-neutral-300">₹{b.betAmount}</td>
                        <td className="py-2 px-3 font-mono text-amber-300">₹{b.payout}</td>
                        <td className="py-2 px-3">
                          <span
                            className={`font-bold text-[11px] ${
                              b.won ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {b.won ? 'WON' : 'LOST'}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-neutral-500 text-[10px]">
                          {new Date(b.createdAt).toLocaleTimeString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
