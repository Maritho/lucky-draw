import React, { useState, useMemo } from 'react';
import { useAppContext } from '../context/AppProvider';
import { WheelDraw } from './WheelDraw';
import { ShuffleDraw } from './ShuffleDraw';
import { Link } from 'react-router-dom';
import { Settings, Play, Trophy, Sparkles, AlertCircle } from 'lucide-react';
import confetti from 'canvas-confetti';
import { playWinSound } from '../utils';
import { motion, AnimatePresence } from 'motion/react';

export function DrawScreen() {
  const { participants, prizes, isAdminAuthed, recordWinner } = useAppContext();
  const [selectedPrizeId, setSelectedPrizeId] = useState<string>('');
  const [isSpinning, setIsSpinning] = useState(false);
  const [predeterminedWinnerId, setPredeterminedWinnerId] = useState<string | null>(null);
  const [winner, setWinner] = useState<{ name: string; prize: string } | null>(null);
  const [drawMode, setDrawMode] = useState<'wheel' | 'shuffle'>('shuffle');

  const availablePrizes = prizes; // Prizes can be drawn multiple times
  const selectedPrize = prizes.find(p => p.id === selectedPrizeId);

  const allEligibleCandidates = useMemo(() => {
    return participants.filter(p => !p.hasWon);
  }, [participants]);

  const priorityCandidates = useMemo(() => {
    if (!selectedPrize) return [];
    
    // First, try to find eligible participants in the target category
    const eligibleInTarget = participants.filter(p => 
      !p.hasWon && 
      (selectedPrize.targetCategory === 'Any' || p.category === selectedPrize.targetCategory)
    );

    // If there are candidates in the target category, return them
    if (eligibleInTarget.length > 0) {
      return eligibleInTarget;
    }
    
    // If target category is exhausted, fallback to any eligible participant
    return allEligibleCandidates;
  }, [participants, selectedPrize, allEligibleCandidates]);

  const handleStartDraw = () => {
    if (!selectedPrize) return;
    if (priorityCandidates.length === 0) {
      alert("No eligible candidates found for this prize.");
      return;
    }
    
    // Select winner behind the scenes
    const winnerIndex = Math.floor(Math.random() * priorityCandidates.length);
    setPredeterminedWinnerId(priorityCandidates[winnerIndex].id);

    setIsSpinning(true);
    setWinner(null);
  };

  const handleSpinComplete = (winnerId: string) => {
    setIsSpinning(false);
    if (!selectedPrize) return;
    
    recordWinner(selectedPrize.id, winnerId);
    const winnerData = participants.find(p => p.id === winnerId);
    
    if (winnerData) {
      setWinner({ name: winnerData.name, prize: selectedPrize.name });
      playWinSound();
      triggerConfetti();
    }
    
    setSelectedPrizeId('');
    setPredeterminedWinnerId(null);
  };

  const triggerConfetti = () => {
    const duration = 8000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 8,
        angle: 60,
        spread: 70,
        origin: { x: 0 },
        colors: ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#6366f1', '#a855f7']
      });
      confetti({
        particleCount: 8,
        angle: 120,
        spread: 70,
        origin: { x: 1 },
        colors: ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#6366f1', '#a855f7']
      });
      
      // Add occasional center bursts
      if (Math.random() > 0.8) {
        confetti({
          particleCount: 15,
          angle: 90,
          spread: 120,
          origin: { x: 0.5, y: 1 },
          colors: ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#6366f1', '#a855f7']
        });
      }

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };
    frame();
  };

  return (
    <div className="h-screen w-screen flex bg-slate-50 text-slate-900 relative overflow-hidden font-sans">
      
      {/* Left Sidebar */}
      <aside className="w-80 h-full bg-white/90 backdrop-blur-xl border-r border-slate-200/80 shadow-xl flex flex-col z-20 shrink-0">
        <div className="p-6 border-b border-slate-100 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-900 to-indigo-600">
              Grand Raffle
            </h1>
            <p className="text-[10px] font-medium text-slate-500 uppercase tracking-widest mt-0.5">Control Panel</p>
          </div>
        </div>

        <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-6">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 shadow-sm">
            <h2 className="text-sm font-bold mb-4 flex items-center gap-2 text-slate-800">
              <Trophy className="w-4 h-4 text-indigo-600" />
              Draw Settings
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Select Prize</label>
                <select
                  value={selectedPrizeId}
                  onChange={(e) => {
                    setSelectedPrizeId(e.target.value);
                    setWinner(null);
                    setIsSpinning(false);
                    setPredeterminedWinnerId(null);
                  }}
                  disabled={isSpinning}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all disabled:opacity-50 shadow-sm"
                >
                  <option value="">-- Choose prize --</option>
                  {availablePrizes.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {selectedPrize && (
                <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-2 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-indigo-500 shrink-0" />
                  <p className="text-xs font-semibold text-indigo-900">
                    {allEligibleCandidates.length} eligible participants
                  </p>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Visual Mode</label>
                <div className="grid grid-cols-2 gap-1 bg-slate-200/60 p-1 rounded-lg border border-slate-200">
                  <button
                    onClick={() => setDrawMode('shuffle')}
                    disabled={isSpinning}
                    className={`py-1.5 px-2 rounded-md text-xs font-bold transition-all ${drawMode === 'shuffle' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                  >
                    Shuffle
                  </button>
                  <button
                    onClick={() => setDrawMode('wheel')}
                    disabled={isSpinning}
                    className={`py-1.5 px-2 rounded-md text-xs font-bold transition-all ${drawMode === 'wheel' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                  >
                    Wheel
                  </button>
                </div>
              </div>

              <button
                onClick={handleStartDraw}
                disabled={!selectedPrize || isSpinning || priorityCandidates.length === 0 || !isAdminAuthed}
                className="w-full mt-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-black tracking-wide py-3 text-sm rounded-xl shadow-lg shadow-indigo-500/25 transition-all transform active:scale-95 disabled:opacity-50 disabled:active:scale-100 flex items-center justify-center gap-2 group"
              >
                <Play className="w-4 h-4 fill-current group-hover:scale-110 transition-transform" />
                START DRAW
              </button>
              
              {!isAdminAuthed && (
                <p className="text-[10px] text-red-500 text-center font-medium leading-tight">
                  Admin login required to draw
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-slate-100 bg-slate-50/50">
          {isAdminAuthed ? (
            <Link to="/admin" className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-white hover:bg-slate-100 border border-slate-200 shadow-sm rounded-xl transition-colors text-xs font-bold text-slate-700">
              <Settings className="w-4 h-4" />
              Dashboard Settings
            </Link>
          ) : (
            <Link to="/admin/login" className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-white hover:bg-slate-100 border border-slate-200 shadow-sm rounded-xl transition-colors text-xs font-bold text-slate-700">
              <Settings className="w-4 h-4" />
              Admin Login
            </Link>
          )}
        </div>
      </aside>

      {/* Main Right Area */}
      <main className="flex-1 h-full relative flex flex-col items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-100/50 via-slate-50/50 to-slate-100/50 p-2 sm:p-4 z-10 overflow-hidden">
        
        {/* Decorative Grid / Accent */}
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.03] pointer-events-none mix-blend-multiply" />
        
        <div className="relative w-full h-full flex-1 flex flex-col items-center justify-center z-10">
          <div className="w-full h-full flex-1 flex flex-col items-center justify-center z-0">
            <AnimatePresence mode="wait">
              {winner ? (
                <motion.div 
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  className="text-center bg-white border border-slate-200 p-12 lg:p-16 rounded-[2.5rem] shadow-2xl relative overflow-hidden w-full max-w-5xl xl:max-w-[75rem]"
                >
                  <div className="absolute inset-0 bg-gradient-to-b from-indigo-50 to-transparent" />
                  <Trophy className="w-20 h-20 text-yellow-500 mx-auto mb-6 drop-shadow-[0_0_15px_rgba(250,204,21,0.3)]" />
                  <h3 className="text-2xl font-medium text-slate-600 mb-2">Congratulations to</h3>
                  <motion.h2 
                    initial={{ y: 20 }}
                    animate={{ y: [0, -15, 0, -10, 0] }}
                    transition={{ duration: 1.5, ease: "easeOut" }}
                    className="text-6xl md:text-8xl lg:text-[7rem] font-black text-slate-900 mb-6 tracking-tight drop-shadow-sm"
                  >
                    {winner.name}
                  </motion.h2>
                  <div className="inline-flex items-center gap-2 px-6 py-3 bg-pink-50 rounded-full border border-pink-100 shadow-sm z-10 relative">
                    <GiftIcon className="w-5 h-5 text-pink-500" />
                    <span className="text-xl font-medium text-pink-700">Won: {winner.prize}</span>
                  </div>
                  
                  <button 
                    onClick={() => setWinner(null)}
                    className="block mt-12 mx-auto text-sm text-slate-500 hover:text-slate-800 transition-colors underline underline-offset-4 relative z-10"
                  >
                    Back to Draw
                  </button>
                </motion.div>
              ) : (
                <motion.div 
                  key="draw"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="w-full h-full flex items-center justify-center flex-1 min-h-[420px]"
                >
                  {drawMode === 'wheel' ? (
                    <WheelDraw 
                      candidates={allEligibleCandidates} 
                      isSpinning={isSpinning}
                      winningId={predeterminedWinnerId}
                      onSpinComplete={handleSpinComplete} 
                    />
                  ) : (
                    <ShuffleDraw
                      candidates={allEligibleCandidates} 
                      isSpinning={isSpinning}
                      winningId={predeterminedWinnerId}
                      onSpinComplete={handleSpinComplete} 
                    />
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>
    </div>
  );
}

function GiftIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="20 12 20 22 4 22 4 12" />
      <rect width="20" height="5" x="2" y="7" />
      <line x1="12" x2="12" y1="22" y2="7" />
      <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
      <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
    </svg>
  );
}
