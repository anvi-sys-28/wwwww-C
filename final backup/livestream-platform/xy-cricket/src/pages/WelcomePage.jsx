import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import ParimatchHeader from '../components/welcome/ParimatchHeader';
import ParimatchSidebar from '../components/welcome/ParimatchSidebar';
import ParimatchCenterFeed from '../components/welcome/ParimatchCenterFeed';
import CricketMatchDetailFeed from '../components/welcome/CricketMatchDetailFeed';
import MiniGamesCenterFeed from '../components/welcome/MiniGamesCenterFeed';
import ParimatchBetslip from '../components/welcome/ParimatchBetslip';
import AviatorGameModal from '../components/welcome/AviatorGameModal';
import AuthModal from '../components/welcome/AuthModal';
import { useCricketData } from '../context/CricketDataContext';
import { casinoAudio } from '../utils/casinoAudio';
import { Receipt, X } from 'lucide-react';

export default function WelcomePage() {
  const { matches, lastUpdatedMatchId, isConnected } = useCricketData();
  const location = useLocation();
  const navigate = useNavigate();

  const isMiniGames =
    location.pathname.startsWith('/play/mini-games') ||
    location.pathname.startsWith('/play/live-games') ||
    location.pathname.startsWith('/play/games');

  // Navigation & Category states
  const [activeNavTab, setActiveNavTab] = useState(isMiniGames ? 'instant-games' : 'live-events');
  const [activeSport, setActiveSport] = useState('cricket');
  const [activeQuickPill, setActiveQuickPill] = useState('all-live');
  const [selectedMatchId, setSelectedMatchId] = useState(null);
  const [selectedMatch, setSelectedMatch] = useState(null);

  // Sync selected match with live real-time score updates
  useEffect(() => {
    if (selectedMatch) {
      const selId = selectedMatch.externalMatchId || selectedMatch.matchId || selectedMatch._id;
      const fresh = matches.find(m => (m.externalMatchId || m.matchId || m._id) === selId);
      if (fresh) {
        setSelectedMatch(prev => ({ ...prev, ...fresh }));
      }
    }
  }, [matches]);

  // Sync tab with route changes
  useEffect(() => {
    if (isMiniGames) {
      setActiveNavTab('instant-games');
    } else if (location.pathname === '/play') {
      setActiveNavTab('live-events');
    }
  }, [isMiniGames, location.pathname]);

  const handleHeaderTabChange = (tabId) => {
    setActiveNavTab(tabId);
    if (tabId === 'instant-games' || tabId === 'live-casino' || tabId === 'slots') {
      navigate('/play/mini-games');
    } else if (tabId === 'live-events' || tabId === 'upcoming') {
      navigate('/play');
    }
  };

  const handleSelectSport = (sportId) => {
    setActiveSport(sportId);
    if (isMiniGames) {
      navigate('/play');
    }
  };

  // Responsive Drawer states (open by default on desktop >= 1024px)
  const [sidebarOpen, setSidebarOpen] = useState(
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [betslipOpen, setBetslipOpen] = useState(false);

  // Modals
  const [showAviator, setShowAviator] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');

  // User & Wallet state
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    try {
      return localStorage.getItem('playin_logged_in') === 'true';
    } catch {
      return false;
    }
  });
  const [user, setUser] = useState(() => {
    try {
      const name = localStorage.getItem('playin_user_name');
      return name ? { name } : null;
    } catch {
      return null;
    }
  });
  const [walletBalance, setWalletBalance] = useState(() => {
    try {
      const savedBal = localStorage.getItem('playin_wallet_balance') || localStorage.getItem('playin_user_coins');
      return savedBal ? parseFloat(savedBal) : 0;
    } catch {
      return 0;
    }
  });

  // Listen to real-time balance changes & authentication events
  useEffect(() => {
    const handleBalanceUpdated = (e) => {
      if (e && typeof e.detail === 'number') {
        setWalletBalance(e.detail);
      } else {
        const val = parseFloat(localStorage.getItem('playin_wallet_balance') || localStorage.getItem('playin_user_coins') || '0');
        setWalletBalance(val);
      }
    };

    const handleAuthChanged = () => {
      const loggedIn = localStorage.getItem('playin_logged_in') === 'true';
      setIsLoggedIn(loggedIn);
      const name = localStorage.getItem('playin_user_name');
      setUser(name ? { name } : null);
      const val = parseFloat(localStorage.getItem('playin_wallet_balance') || localStorage.getItem('playin_user_coins') || '0');
      setWalletBalance(val);

      if (loggedIn && name) {
        fetch(`/api/casino/balance?userId=${encodeURIComponent(name)}`)
          .then(res => res.json())
          .then(data => {
            if (data && typeof data.coins === 'number') {
              setWalletBalance(data.coins);
              localStorage.setItem('playin_wallet_balance', String(data.coins));
              localStorage.setItem('playin_user_coins', String(data.coins));
            }
          })
          .catch(() => {});
      }
    };

    window.addEventListener('playin_balance_updated', handleBalanceUpdated);
    window.addEventListener('playin_auth_changed', handleAuthChanged);

    // Initial sync if logged in
    const initialName = localStorage.getItem('playin_user_name');
    if (initialName) {
      fetch(`/api/casino/balance?userId=${encodeURIComponent(initialName)}`)
        .then(res => res.json())
        .then(data => {
          if (data && typeof data.coins === 'number') {
            setWalletBalance(data.coins);
            localStorage.setItem('playin_wallet_balance', String(data.coins));
            localStorage.setItem('playin_user_coins', String(data.coins));
          }
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener('playin_balance_updated', handleBalanceUpdated);
      window.removeEventListener('playin_auth_changed', handleAuthChanged);
    };
  }, []);

  // Betslip initial state
  const [bets, setBets] = useState([
    {
      id: 'default-acc-pakistan',
      matchId: 'acc-u19',
      tournament: 'Youth teams. ACC U-19',
      eventDate: 'Nov 08, 10:30',
      selection: 'Pakistan U-19',
      odds: '1.61',
      suspended: true
    }
  ]);

  // Placed Bets History
  const [myBets, setMyBets] = useState(() => {
    try {
      const saved = localStorage.getItem('playin_my_bets');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [betAmount, setBetAmount] = useState(500);

  // Add / Toggle odds selection into betslip
  const handleSelectOdds = (selection) => {
    setBets((prev) => {
      const exists = prev.some((b) => b.id === selection.id);
      if (exists) {
        return prev.filter((b) => b.id !== selection.id);
      }
      return [...prev, selection];
    });
    // On mobile, auto-open betslip or show badge
    if (window.innerWidth < 1024) {
      setBetslipOpen(true);
    }
  };

  const handleRemoveBet = (betId) => {
    casinoAudio.playOddsClick();
    setBets((prev) => prev.filter((b) => b.id !== betId));
  };

  const handleClearAllBets = () => {
    casinoAudio.playOddsClick();
    setBets([]);
  };

  const handlePlaceBet = (amount, potentialWin, placedSelections) => {
    setWalletBalance((prev) => {
      const nextBal = Math.max(0, prev - amount);
      try {
        localStorage.setItem('playin_wallet_balance', String(nextBal));
      } catch {}
      return nextBal;
    });

    const items = placedSelections && placedSelections.length > 0 ? placedSelections : bets;
    const newPlaced = items.map((b) => ({
      id: 'mb-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      tournament: b.tournament || 'Live Cricket Match',
      eventDate: b.eventDate || 'Live In-Play',
      selection: b.selection || 'Winner Selection',
      odds: b.odds || '1.80',
      stake: amount,
      potentialWin: (amount * (parseFloat(b.odds) || 1.8)).toFixed(2),
      status: 'In-Play'
    }));

    setMyBets((prev) => {
      const updated = [...newPlaced, ...prev];
      try {
        localStorage.setItem('playin_my_bets', JSON.stringify(updated));
      } catch {}
      return updated;
    });

    // Clear active selections from slip
    setBets([]);
  };

  const handleLoginSuccess = (userData) => {
    setIsLoggedIn(true);
    setUser(userData);
  };

  const handleUpdateWallet = (delta) => {
    setWalletBalance((prev) => {
      const nextBal = Math.max(0, prev + delta);
      try {
        localStorage.setItem('playin_wallet_balance', String(nextBal));
      } catch {}
      return nextBal;
    });
  };

  const handleSelectSidebarMatch = (match) => {
    setSelectedMatch(match);
    const mId = match.externalMatchId || match.matchId || match._id;
    setSelectedMatchId(mId);
    if (isMiniGames) {
      navigate('/play');
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0d0d] text-slate-100 font-sans selection:bg-[#ffde00] selection:text-black flex flex-col">
      {/* 1. TOP HEADER (XY BET Navigation & Brand) */}
      <ParimatchHeader
        activeNavTab={activeNavTab}
        setActiveNavTab={handleHeaderTabChange}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        onOpenLogin={() => {
          setAuthMode('login');
          setAuthModalOpen(true);
        }}
        onOpenSignup={() => {
          setAuthMode('signup');
          setAuthModalOpen(true);
        }}
        isLoggedIn={isLoggedIn}
        walletBalance={walletBalance}
        onOpenSearch={() => {}}
      />

      {/* 2. MAIN 3-COLUMN LAYOUT (Sidebar - Center Content - Betslip) */}
      <div className="flex-1 flex w-full relative">
        {/* Left Sports Sidebar with LIVE CRICKET Dropdown */}
        <ParimatchSidebar
          activeSport={activeSport}
          setActiveSport={handleSelectSport}
          isOpen={sidebarOpen}
          onCloseMobile={() => setSidebarOpen(false)}
          liveMatches={matches}
          selectedMatchId={selectedMatchId}
          onSelectSidebarMatch={handleSelectSidebarMatch}
        />

        {/* Center Main Sports & Casino Feed OR Cricket Detailed Analytics OR Mini Games Arena */}
        {isMiniGames ? (
          <MiniGamesCenterFeed
            onOpenAviator={() => setShowAviator(true)}
            initialCategory={
              location.pathname.startsWith('/play/live-games')
                ? 'live-casino'
                : 'all'
            }
          />
        ) : selectedMatch ? (
          <CricketMatchDetailFeed
            match={selectedMatch}
            onBack={() => {
              setSelectedMatch(null);
              setSelectedMatchId(null);
            }}
            onSelectOdds={handleSelectOdds}
            selectedBetIds={bets.map((b) => b.id)}
          />
        ) : (
          <ParimatchCenterFeed
            onSelectOdds={handleSelectOdds}
            selectedBetIds={bets.map((b) => b.id)}
            onOpenAviator={() => setShowAviator(true)}
            activeQuickPill={activeQuickPill}
            setActiveQuickPill={setActiveQuickPill}
            liveMatches={matches}
            lastUpdatedMatchId={lastUpdatedMatchId}
            onSelectMatch={(m) => {
              setSelectedMatch(m);
              const mId = m.externalMatchId || m.matchId || m._id;
              setSelectedMatchId(mId);
            }}
          />
        )}

        {/* Right Betslip Drawer */}
        <ParimatchBetslip
          bets={bets}
          myBets={myBets}
          onRemoveBet={handleRemoveBet}
          onClearAllBets={handleClearAllBets}
          betAmount={betAmount}
          setBetAmount={setBetAmount}
          isLoggedIn={isLoggedIn}
          onPlaceBet={handlePlaceBet}
          onOpenLogin={() => {
            setAuthMode('login');
            setAuthModalOpen(true);
          }}
          walletBalance={walletBalance}
          isOpen={betslipOpen}
          onCloseMobile={() => setBetslipOpen(false)}
        />
      </div>

      {/* Mobile Floating Betslip Toggle Button */}
      <div className="lg:hidden fixed bottom-4 right-4 z-40">
        <button
          onClick={() => setBetslipOpen((prev) => !prev)}
          className="flex items-center gap-2 px-4 py-3 rounded-full bg-[#ffde00] text-black font-black uppercase text-xs shadow-2xl shadow-[#ffde00]/40 transform active:scale-95 cursor-pointer"
        >
          <Receipt className="w-4 h-4" />
          <span>Betslip</span>
          {bets.length > 0 && (
            <span className="w-5 h-5 rounded-full bg-black text-[#ffde00] font-mono text-[10px] flex items-center justify-center">
              {bets.length}
            </span>
          )}
        </button>
      </div>

      {/* Mobile Backdrop for left sidebar */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden fixed inset-0 z-20 bg-black/60 backdrop-blur-sm"
        />
      )}

      {/* Mobile Backdrop for right betslip */}
      {betslipOpen && (
        <div
          onClick={() => setBetslipOpen(false)}
          className="lg:hidden fixed inset-0 z-20 bg-black/60 backdrop-blur-sm"
        />
      )}

      {/* 3. INTERACTIVE MODALS */}
      {/* Aviator Crash Game Modal */}
      <AviatorGameModal
        isOpen={showAviator}
        onClose={() => setShowAviator(false)}
        walletBalance={walletBalance}
        onUpdateWallet={handleUpdateWallet}
      />

      {/* Authentication Modal with Skip Login Development feature */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        mode={authMode}
        onSwitchMode={(mode) => setAuthMode(mode)}
        onSuccess={handleLoginSuccess}
      />
    </div>
  );
}
