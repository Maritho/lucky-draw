import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { playTickSound } from '../utils';

interface ShuffleDrawProps {
  candidates: { id: string; name: string }[];
  isSpinning: boolean;
  winningId?: string | null;
  onSpinComplete: (winnerId: string) => void;
}

const COLORS = [
  'text-red-500',
  'text-orange-500',
  'text-amber-500',
  'text-green-500',
  'text-emerald-500',
  'text-blue-500',
  'text-indigo-500',
  'text-violet-500',
  'text-fuchsia-500',
  'text-pink-500'
];

export function ShuffleDraw({ candidates, isSpinning, winningId, onSpinComplete }: ShuffleDrawProps) {
  const [displayedNames, setDisplayedNames] = useState<string[]>(['???', '???', '???']);
  const [currentColors, setCurrentColors] = useState<string[]>(['text-slate-300', 'text-slate-800', 'text-slate-300']);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (isSpinning && candidates.length > 0) {
      const totalDuration = 6000; // 6 seconds total
      const fastDuration = 4000; // 4 seconds of constant speed
      const startTime = performance.now();
      
      let nextTickTime = 0;
      let animationFrame: number;
      
      let targetIndex = Math.floor(Math.random() * candidates.length);
      if (winningId) {
        const foundIndex = candidates.findIndex(c => c.id === winningId);
        if (foundIndex !== -1) {
          targetIndex = foundIndex;
        }
      }

      const animate = (time: number) => {
        const elapsed = time - startTime;
        
        if (elapsed < totalDuration) {
          if (elapsed >= nextTickTime) {
             // Change names
             const r1 = Math.floor(Math.random() * candidates.length);
             const r2 = Math.floor(Math.random() * candidates.length);
             const r3 = Math.floor(Math.random() * candidates.length);
             setDisplayedNames([candidates[r1].name, candidates[r2].name, candidates[r3].name]);
             
             // Change color randomly
             setCurrentColors([
               COLORS[Math.floor(Math.random() * COLORS.length)],
               COLORS[Math.floor(Math.random() * COLORS.length)],
               COLORS[Math.floor(Math.random() * COLORS.length)]
             ]);
             
             setTick(t => t + 1);
             playTickSound();
             
             // Calculate next interval
             let interval = 50; // fast speed: 50ms per tick
             if (elapsed > fastDuration) {
                // slow down smoothly from 4s to 6s
                const slowdownProgress = (elapsed - fastDuration) / (totalDuration - fastDuration);
                const easeProgress = Math.pow(slowdownProgress, 3); // cubic ease-in for delay
                interval = 50 + (easeProgress * 600); // interval increases up to 650ms
             }
             nextTickTime = elapsed + interval;
          }
          
          animationFrame = requestAnimationFrame(animate);
        } else {
          setDisplayedNames([
            candidates[Math.floor(Math.random() * candidates.length)].name,
            candidates[targetIndex].name,
            candidates[Math.floor(Math.random() * candidates.length)].name
          ]);
          setCurrentColors(['text-slate-300', 'text-slate-900', 'text-slate-300']); // Final solid color
          setTick(t => t + 1);
          onSpinComplete(candidates[targetIndex].id);
        }
      };
      
      animationFrame = requestAnimationFrame(animate);
      return () => cancelAnimationFrame(animationFrame);
    } else if (!isSpinning && !winningId) {
      setDisplayedNames(['???', '???', '???']);
      setCurrentColors(['text-slate-300', 'text-slate-800', 'text-slate-300']);
    }
  }, [isSpinning, candidates, winningId, onSpinComplete]);

  return (
    <div className="flex justify-center items-center min-h-[550px] w-full">
      <div className="bg-white border-[3px] border-indigo-50 p-12 lg:p-16 rounded-[3rem] shadow-[0_20px_60px_rgba(99,102,241,0.15)] w-full max-w-5xl xl:max-w-[80rem] text-center overflow-hidden relative group min-h-[450px] xl:min-h-[550px] flex flex-col justify-center">
        
        {/* Animated background effects during spinning */}
        {isSpinning && (
          <>
            <motion.div 
              animate={{ rotate: 360 }} 
              transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
              className="absolute -inset-[150%] opacity-30 pointer-events-none"
              style={{
                background: 'conic-gradient(from 0deg, transparent 0deg, transparent 200deg, #818cf8 360deg)'
              }}
            />
            <div className="absolute inset-0 bg-white/70 backdrop-blur-[1px] pointer-events-none" />
            
            {/* Pulsing overlay */}
            <motion.div 
              animate={{ opacity: [0.2, 0.5, 0.2] }}
              transition={{ repeat: Infinity, duration: 1 }}
              className="absolute inset-0 bg-gradient-to-tr from-indigo-100/30 via-transparent to-pink-100/30 pointer-events-none"
            />
          </>
        )}

        <div className="relative z-10 flex flex-col items-center justify-center">
          <div className="flex flex-col items-center justify-center relative w-full space-y-4 md:space-y-8 min-h-[250px]">
            <AnimatePresence mode="popLayout">
              {displayedNames.map((name, index) => {
                const isCenter = index === 1;
                return (
                  <motion.div
                    key={`${index}-${name}-${tick}`}
                    initial={{ y: 20, opacity: 0, scale: 0.9 }}
                    animate={{ 
                      y: 0, 
                      opacity: isCenter ? 1 : 0.3, 
                      scale: isCenter ? 1 : 0.7 
                    }}
                    exit={{ y: -20, opacity: 0, scale: 0.9 }}
                    transition={{ 
                      type: "spring", 
                      stiffness: 400, 
                      damping: 30,
                      mass: 0.5 
                    }}
                    className={`text-4xl md:text-6xl lg:text-[5.5rem] leading-none font-black tracking-tight break-words drop-shadow-sm ${currentColors[index]}`}
                  >
                    {name}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
