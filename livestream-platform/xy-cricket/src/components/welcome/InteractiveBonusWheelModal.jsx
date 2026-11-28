import React, { useState } from 'react';
import { X, Sparkles, Trophy, Award, Gift, CheckCircle2 } from 'lucide-react';
import { casinoAudio } from '../../utils/casinoAudio';

const WHEEL_SEGMENTS = [
  { label: '₹4,000 INR Bonus', color: '#ffde00', text: '#000000', bonus: 4000 },
  { label: '50 Free Spins', color: '#161922', text: '#ffde00', bonus: '50_FS' },
  { label: '160% Match Bonus', color: '#dc2626', text: '#ffffff', bonus: '160_MATCH' },
  { label: '₹1,000 Free Bet', color: '#0284c7', text: '#ffffff', bonus: 1000 },
  { label: 'VIP Multiplier', color: '#7c3aed', text: '#ffffff', bonus: 'VIP_BOOST' },
  { label: '75 Free Spins', color: '#059669', text: '#ffffff', bonus: '75_FS' },
];

export default function InteractiveBonusWheelModal({
  isOpen,
  onClose,
  onApplyBonus
}) {
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [wonPrize, setWonPrize] = useState(null);

  if (!isOpen) return null;

  const handleSpin = () => {
    if (spinning) return;
    setSpinning(true);
    setWonPrize(null);

    // Play tick sound interval
    let tickCount = 0;
    const tickInterval = setInterval(() => {
      casinoAudio.playWheelTick();
      tickCount++;
      if (tickCount > 25) clearInterval(tickInterval);
    }, 120);

    // Pick winning segment (e.g., ₹4,000 INR Bonus or 160% Match Bonus)
    const winningIndex = Math.floor(Math.random() * WHEEL_SEGMENTS.length);
    const segmentAngle = 360 / WHEEL_SEGMENTS.length;
    // Calculate final angle with at least 5 full spins (1800 deg)
    const extraSpins = 360 * 5;
    const targetAngle = extraSpins + (360 - winningIndex * segmentAngle - segmentAngle / 2);

    const newRotation = rotation + targetAngle;
    setRotation(newRotation);

    setTimeout(() => {
      clearInterval(tickInterval);
      const prize = WHEEL_SEGMENTS[winningIndex];
      setWonPrize(prize);
      setSpinning(false);
      casinoAudio.playCasinoFanfare();
      casinoAudio.playCoinShower();

      if (onApplyBonus) {
        onApplyBonus(prize);
      }
    }, 4000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-md bg-[#13151c] border-2 border-[#ffde00]/60 rounded-2xl p-6 shadow-2xl text-center overflow-hidden">
        
        {/* Glow ambient background */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-64 bg-[#ffde00]/15 rounded-full blur-3xl pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full bg-[#1e222e] text-slate-300 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Badge & Title */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ffde00]/10 border border-[#ffde00]/30 text-[#ffde00] text-xs font-black uppercase tracking-widest mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          <span>APP BONUS WHEEL</span>
        </div>

        <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight">
          SPIN TO WIN YOUR PACK
        </h3>
        <p className="text-xs text-slate-400 mt-1 mb-5">
          Grab 1 of 3 premier bonus packs instantly credited to your wallet!
        </p>

        {/* Wheel Container */}
        <div className="relative w-64 h-64 mx-auto my-4 flex items-center justify-center">
          {/* Wheel Pointer (Indicator Arrow) */}
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[14px] border-l-transparent border-r-[14px] border-r-transparent border-t-[22px] border-t-[#ffde00] filter drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]" />

          {/* SVG Rotating Wheel */}
          <div
            className="w-full h-full rounded-full border-4 border-[#ffde00] shadow-[0_0_25px_rgba(255,222,0,0.4)] overflow-hidden transition-transform duration-[4000ms] ease-out"
            style={{ transform: `rotate(${rotation}deg)` }}
          >
            <svg viewBox="0 0 100 100" className="w-full h-full">
              {WHEEL_SEGMENTS.map((seg, idx) => {
                const angle = 360 / WHEEL_SEGMENTS.length;
                const startAngle = idx * angle;
                const endAngle = startAngle + angle;

                const x1 = 50 + 50 * Math.cos((Math.PI * (startAngle - 90)) / 180);
                const y1 = 50 + 50 * Math.sin((Math.PI * (startAngle - 90)) / 180);
                const x2 = 50 + 50 * Math.cos((Math.PI * (endAngle - 90)) / 180);
                const y2 = 50 + 50 * Math.sin((Math.PI * (endAngle - 90)) / 180);

                const textAngle = startAngle + angle / 2;
                const textRad = (Math.PI * (textAngle - 90)) / 180;
                const tx = 50 + 32 * Math.cos(textRad);
                const ty = 50 + 32 * Math.sin(textRad);

                return (
                  <g key={idx}>
                    <path
                      d={`M 50 50 L ${x1} ${y1} A 50 50 0 0 1 ${x2} ${y2} Z`}
                      fill={seg.color}
                      stroke="#1e222e"
                      strokeWidth="0.5"
                    />
                    <text
                      x={tx}
                      y={ty}
                      fill={seg.text}
                      fontSize="4.2"
                      fontWeight="900"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${textAngle}, ${tx}, ${ty})`}
                    >
                      {seg.label}
                    </text>
                  </g>
                );
              })}
              {/* Center Hub */}
              <circle cx="50" cy="50" r="10" fill="#0e1015" stroke="#ffde00" strokeWidth="2" />
              <circle cx="50" cy="50" r="4" fill="#ffde00" />
            </svg>
          </div>
        </div>

        {/* Prize Notification */}
        {wonPrize && (
          <div className="my-3 p-3 rounded-xl bg-gradient-to-r from-amber-500/20 via-yellow-500/20 to-amber-500/20 border border-[#ffde00]/50 text-white animate-bounce">
            <div className="flex items-center justify-center gap-2 text-[#ffde00] font-black text-sm uppercase">
              <Trophy className="w-4 h-4" />
              <span>CONGRATULATIONS! YOU WON:</span>
            </div>
            <div className="text-lg font-black text-white mt-1">
              {wonPrize.label}
            </div>
          </div>
        )}

        {/* Spin Action CTA */}
        <div className="mt-4">
          <button
            onClick={handleSpin}
            disabled={spinning}
            className="w-full py-3.5 rounded-xl bg-[#ffde00] hover:bg-[#ffe633] text-black font-black uppercase text-sm tracking-wider shadow-xl shadow-[#ffde00]/30 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {spinning ? 'SPINNING...' : wonPrize ? 'SPIN AGAIN' : 'SPIN NOW'}
          </button>
        </div>

      </div>
    </div>
  );
}
