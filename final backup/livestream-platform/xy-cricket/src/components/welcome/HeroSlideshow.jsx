import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import CountryFlag from '../common/CountryFlag';
import { casinoAudio } from '../../utils/casinoAudio';

export default function HeroSlideshow({
  liveMatches = [],
  lastUpdatedMatchId,
  onSelectOdds,
  selectedBetIds = []
}) {
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const autoPlayTimerRef = useRef(null);

  // Group live matches into chunks of 4 matches per slide
  const cricketSlides = [];
  const chunkSize = 4;
  const matchesToChunk = liveMatches.length > 0 ? liveMatches : [];

  for (let i = 0; i < matchesToChunk.length; i += chunkSize) {
    cricketSlides.push({
      type: 'cricket',
      matches: matchesToChunk.slice(i, i + chunkSize),
      partIndex: Math.floor(i / chunkSize) + 1,
      totalParts: Math.ceil(matchesToChunk.length / chunkSize),
      bgImage: '/images/slides/cricket-stadium.jpg'
    });
  }

  // Casino Game slides - Clean, simple, no emojis, full visual background
  const casinoSlides = [
    {
      type: 'casino',
      id: 'roulette',
      title: 'ROULETTE',
      subtitle: 'Spin and Win with Instant Live Multipliers',
      gameRoute: '/play/game/roulette',
      buttonText: 'Play Now',
      bgImage: '/images/slides/roulette-banner.jpg'
    },
    {
      type: 'casino',
      id: 'andar-bahar',
      title: 'ANDAR BAHAR',
      subtitle: 'Predict Andar or Bahar with Fast Instant Payouts',
      gameRoute: '/play/game/andar-bahar',
      buttonText: 'Play Now',
      bgImage: '/images/slides/andar-bahar-banner.jpg'
    },
    {
      type: 'casino',
      id: 'mines',
      title: 'CRYSTAL MINES',
      subtitle: 'Uncover Diamonds, Dodge Mines and Cash Out',
      gameRoute: '/play/game/mines',
      buttonText: 'Play Now',
      bgImage: '/images/slides/crystal-mines-banner.jpg'
    }
  ];

  // Combined slides: cricket slides followed by casino slides
  const allSlides = [...cricketSlides, ...casinoSlides];

  // Auto-play timer (advances smoothly every 6.5 seconds)
  useEffect(() => {
    if (isPaused || allSlides.length <= 1) return;

    autoPlayTimerRef.current = setInterval(() => {
      setCurrentSlideIndex((prev) => (prev + 1) % allSlides.length);
    }, 6500);

    return () => {
      if (autoPlayTimerRef.current) clearInterval(autoPlayTimerRef.current);
    };
  }, [isPaused, allSlides.length]);

  const handlePrev = () => {
    casinoAudio.playOddsClick();
    setCurrentSlideIndex((prev) => (prev === 0 ? allSlides.length - 1 : prev - 1));
  };

  const handleNext = () => {
    casinoAudio.playOddsClick();
    setCurrentSlideIndex((prev) => (prev + 1) % allSlides.length);
  };

  return (
    <div
      className="relative rounded-2xl overflow-hidden bg-[#141414] border border-[#2b2b2b] shadow-[0_4px_20px_rgba(0,0,0,0.6)] transition-all group w-full"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Floating Circular Prev & Next Navigation Arrows - Hidden by default, visible ONLY on hover */}
      <button
        onClick={handlePrev}
        className="w-9 h-9 rounded-full bg-black/70 hover:bg-black/90 text-white flex items-center justify-center absolute left-3 top-1/2 -translate-y-1/2 z-30 transition-all duration-300 shadow-xl active:scale-95 opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto"
        title="Previous Slide"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      <button
        onClick={handleNext}
        className="w-9 h-9 rounded-full bg-black/70 hover:bg-black/90 text-white flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2 z-30 transition-all duration-300 shadow-xl active:scale-95 opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto"
        title="Next Slide"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {/* Smooth Horizontal Carousel Track - Slides smoothly from left to right */}
      <div className="relative w-full overflow-hidden">
        <div
          className="flex w-full transition-transform duration-700 ease-out"
          style={{
            transform: `translateX(-${currentSlideIndex * 100}%)`
          }}
        >
          {allSlides.map((slide, sIdx) => {
            if (slide.type === 'cricket') {
              return (
                <div
                  key={`slide-${sIdx}`}
                  className="w-full shrink-0 flex-none min-h-[300px] p-4 sm:p-6 sm:px-12 relative bg-cover bg-center flex flex-col justify-center"
                  style={{
                    backgroundImage: `linear-gradient(to bottom, rgba(10, 12, 18, 0.55) 0%, rgba(9, 10, 15, 0.82) 100%), url('${slide.bgImage}')`
                  }}
                >
                  {/* Top Minimal Status */}
                  <div className="flex items-center justify-between pb-3">
                    <span className="text-xs font-black uppercase text-[#ffde00] tracking-wider flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                      <span>LIVE CRICKET • SLIDE {slide.partIndex} OF {slide.totalParts}</span>
                    </span>
                  </div>

                  {/* 4 Match Boxes Grid */}
                  <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {slide.matches.map((m, idx) => {
                      const mId = m.externalMatchId || m.matchId || m._id || `slide-m-${idx}`;
                      const teamA = m.teams?.teamA?.name || m.battingTeam || m.teamA || 'Team 1';
                      const teamB = m.teams?.teamB?.name || m.bowlingTeam || m.teamB || 'Team 2';
                      const scoreObj = m.currentScore || m.scores?.teamA || {};
                      const runs = scoreObj.runs ?? 0;
                      const wickets = scoreObj.wickets ?? 0;
                      const overs = scoreObj.overs || m.currentOvers || '0.0';
                      const crr = scoreObj.runRate || (overs > 0 ? (runs / parseFloat(overs)).toFixed(2) : '4.50');
                      const isUpdated = lastUpdatedMatchId === mId;

                      const odds1 = (1.50 + ((runs % 7) * 0.08)).toFixed(2);
                      const odds2 = (2.40 - ((wickets % 4) * 0.15)).toFixed(2);

                      const odd1Selected = selectedBetIds.includes(`${mId}_1`);
                      const odd2Selected = selectedBetIds.includes(`${mId}_2`);

                      return (
                        <div
                          key={mId}
                          className={`backdrop-blur-md bg-[#161616]/95 border rounded-xl p-3 flex flex-col justify-between transition-all duration-300 shadow-xl ${
                            isUpdated
                              ? 'border-2 border-[#ffde00] shadow-[0_0_18px_rgba(255,222,0,0.35)] scale-[1.01]'
                              : 'border border-[#2b2b2b] hover:border-[#ffde00] shadow-[0_4px_12px_rgba(0,0,0,0.5)] hover:bg-[#1e1e1e]'
                          }`}
                        >
                          <div>
                            {/* Match Header */}
                            <div className="flex items-center justify-between text-[10px] text-neutral-300 mb-2">
                              <span className="truncate max-w-[130px] font-semibold">
                                {m.seriesName || m.tournament || 'T20 Asia Cup'}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 font-mono font-bold text-[9px] flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                                LIVE
                              </span>
                            </div>

                            {/* Teams & Real-Time Score */}
                            <div className="space-y-1.5 my-2">
                              <div className="flex items-center justify-between text-xs">
                                <div className="flex items-center gap-1.5 min-w-0 pr-2">
                                  <CountryFlag team={teamA} size="xs" />
                                  <span className="font-bold text-white truncate">
                                    {teamA}
                                  </span>
                                </div>
                                <span className={`font-mono font-bold text-amber-400 shrink-0 ${isUpdated ? 'animate-bounce text-[#ffde00]' : ''}`}>
                                  {runs}/{wickets}
                                </span>
                              </div>
                              <div className="flex items-center justify-between text-xs">
                                <div className="flex items-center gap-1.5 min-w-0 pr-2">
                                  <CountryFlag team={teamB} size="xs" />
                                  <span className="font-bold text-neutral-300 truncate">
                                    {teamB}
                                  </span>
                                </div>
                                <span className="font-mono text-neutral-400 shrink-0 text-[11px]">
                                  ({overs} ov)
                                </span>
                              </div>
                            </div>

                            <div className="text-[10px] font-mono text-neutral-400">
                              CRR: <span className="text-neutral-200 font-semibold">{crr}</span>
                            </div>
                          </div>

                          {/* Interactive Live Odds */}
                          <div className="pt-2.5 mt-2 border-t border-[#262626] grid grid-cols-2 gap-1.5">
                            <button
                              onClick={() => {
                                casinoAudio.playOddsClick();
                                onSelectOdds({
                                  id: `${mId}_1`,
                                  matchId: mId,
                                  tournament: m.seriesName || m.tournament || 'Live Match',
                                  selection: teamA,
                                  odds: odds1,
                                  suspended: false,
                                  eventDate: 'In-Play Live'
                                });
                              }}
                              className={`flex items-center justify-between px-2 py-1 rounded text-xs font-mono transition-all border border-[#2b2b2b] ${
                                odd1Selected
                                  ? 'bg-[#ffde00] border-[#ffde00] text-black font-black shadow-md shadow-[#ffde00]/25'
                                  : 'bg-[#202020] hover:bg-[#282828] text-neutral-200'
                              }`}
                            >
                              <span className="text-[10px] opacity-75">1</span>
                              <span className="font-bold">{odds1}</span>
                            </button>

                            <button
                              onClick={() => {
                                casinoAudio.playOddsClick();
                                onSelectOdds({
                                  id: `${mId}_2`,
                                  matchId: mId,
                                  tournament: m.seriesName || m.tournament || 'Live Match',
                                  selection: teamB,
                                  odds: odds2,
                                  suspended: false,
                                  eventDate: 'In-Play Live'
                                });
                              }}
                              className={`flex items-center justify-between px-2 py-1 rounded text-xs font-mono transition-all border border-[#2b2b2b] ${
                                odd2Selected
                                  ? 'bg-[#ffde00] border-[#ffde00] text-black font-black shadow-md shadow-[#ffde00]/25'
                                  : 'bg-[#202020] hover:bg-[#282828] text-neutral-200'
                              }`}
                            >
                              <span className="text-[10px] opacity-75">2</span>
                              <span className="font-bold">{odds2}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            }

            // Casino Slide
            return (
              <div
                key={`slide-${sIdx}`}
                className="w-full shrink-0 flex-none min-h-[300px] p-6 sm:p-8 sm:px-14 flex flex-col justify-end relative bg-cover bg-center"
                style={{
                  backgroundImage: `url('${slide.bgImage}')`
                }}
              >
                {/* Clean bottom glass banner */}
                <div className="relative z-10 bg-black/65 backdrop-blur-md border border-white/10 rounded-2xl p-4 sm:p-5 max-w-xl mx-auto w-full text-center shadow-2xl">
                  <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight uppercase drop-shadow-md">
                    {slide.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-200 font-medium mt-1 drop-shadow-sm">
                    {slide.subtitle}
                  </p>

                  <div className="mt-3">
                    <Link
                      to={slide.gameRoute}
                      className="inline-block px-7 py-2 rounded-md bg-[#ffde00] hover:bg-[#ffe633] text-black font-black uppercase text-xs tracking-wider shadow-lg shadow-[#ffde00]/30 transition-all active:scale-95"
                    >
                      {slide.buttonText}
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
