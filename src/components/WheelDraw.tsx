import React, { useRef, useEffect, useState } from 'react';
import { playTickSound } from '../utils';

interface WheelDrawProps {
  candidates: { id: string; name: string }[];
  isSpinning: boolean;
  winningId?: string | null;
  onSpinComplete: (winnerId: string) => void;
}

const COLORS = [
  '#ef4444', // Merah (Red)
  '#f97316', // Jingga (Orange)
  '#eab308', // Kuning (Yellow)
  '#22c55e', // Hijau (Green)
  '#3b82f6', // Biru (Blue)
  '#6366f1', // Nila (Indigo)
  '#a855f7', // Ungu (Violet)
];

export function WheelDraw({ candidates, isSpinning, winningId, onSpinComplete }: WheelDrawProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rotationRef = useRef(0);
  const animationRef = useRef<number | null>(null);
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const drawWheel = (rotation: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const center = size / 2;
    const radius = size / 2 - 10;
    
    ctx.clearRect(0, 0, size, size);

    if (candidates.length === 0) {
      ctx.beginPath();
      ctx.arc(center, center, radius, 0, 2 * Math.PI);
      ctx.fillStyle = '#f3f4f6';
      ctx.fill();
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#9ca3af';
      ctx.font = '20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('No Candidates', center, center);
      return;
    }

    const arc = (2 * Math.PI) / candidates.length;

    candidates.forEach((candidate, i) => {
      const angle = rotation + i * arc;
      
      ctx.beginPath();
      ctx.arc(center, center, radius, angle, angle + arc, false);
      ctx.lineTo(center, center);
      ctx.fillStyle = COLORS[i % COLORS.length];
      ctx.fill();

      // Draw text
      ctx.save();
      ctx.translate(center, center);
      ctx.rotate(angle + arc / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px sans-serif';
      // Truncate text if needed
      const text = candidate.name.length > 15 ? candidate.name.substring(0, 15) + '...' : candidate.name;
      ctx.fillText(text, radius - 20, 5);
      ctx.restore();
    });

    // Draw center dot
    ctx.beginPath();
    ctx.arc(center, center, 20, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 4;
    ctx.stroke();
  };

  useEffect(() => {
    drawWheel(rotationRef.current);
  }, [candidates, windowWidth]);

  useEffect(() => {
    if (isSpinning && candidates.length > 0) {
      const duration = 10000; // 10 seconds
      const startTime = performance.now();
      const initialRotation = rotationRef.current;
      
      let targetIndex = Math.floor(Math.random() * candidates.length);
      if (winningId) {
        const foundIndex = candidates.findIndex(c => c.id === winningId);
        if (foundIndex !== -1) {
          targetIndex = foundIndex;
        }
      }

      const arc = (2 * Math.PI) / candidates.length;
      
      // We want the arrow to land on targetIndex.
      // Arrow is at -PI/2 relative to the canvas.
      // The slice angle for targetIndex starts at targetIndex * arc and ends at (targetIndex + 1) * arc.
      // Let's pick a random angle within this slice (avoid edges).
      const sliceRandomOffset = (Math.random() * 0.8 + 0.1) * arc;
      
      // We want: (rotation + targetIndex * arc + sliceRandomOffset) % 2PI = 1.5 PI (which is -PI/2)
      // So target final rotation (modulo 2PI) = 1.5 PI - (targetIndex * arc + sliceRandomOffset)
      let targetRotationMod = (1.5 * Math.PI - (targetIndex * arc + sliceRandomOffset)) % (2 * Math.PI);
      if (targetRotationMod < 0) targetRotationMod += 2 * Math.PI;

      const currentRotationMod = initialRotation % (2 * Math.PI);
      
      let rotationDiff = targetRotationMod - currentRotationMod;
      if (rotationDiff < 0) rotationDiff += 2 * Math.PI;
      
      // Add extra spins (between 10 and 20)
      const extraSpins = Math.floor(10 + Math.random() * 10);
      const totalRotation = rotationDiff + extraSpins * 2 * Math.PI;
      
      let lastTickAngle = initialRotation;

      const animate = (time: number) => {
        const elapsed = time - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // Ease out cubic
        const easeProgress = 1 - Math.pow(1 - progress, 3);
        
        rotationRef.current = initialRotation + totalRotation * easeProgress;
        drawWheel(rotationRef.current);

        // Sound logic
        if (rotationRef.current - lastTickAngle > arc) {
          playTickSound();
          lastTickAngle += arc; // or = rotationRef.current
        }

        if (progress < 1) {
          animationRef.current = requestAnimationFrame(animate);
        } else {
          // Finished
          const normalizedRotation = rotationRef.current % (2 * Math.PI);
          let arrowAngle = (1.5 * Math.PI - normalizedRotation) % (2 * Math.PI);
          if (arrowAngle < 0) arrowAngle += 2 * Math.PI;
          
          const winningIndex = Math.floor(arrowAngle / arc);
          const winner = candidates[winningIndex];
          
          onSpinComplete(winner.id);
        }
      };

      animationRef.current = requestAnimationFrame(animate);
    }

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isSpinning, candidates, winningId]);

  const canvasSize = Math.min(550, windowWidth - 40, typeof window !== 'undefined' ? window.innerHeight - 250 : 550);

  return (
    <div className="relative flex justify-center items-center">
      {/* Pointer */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-2 z-10 w-0 h-0 border-l-[15px] border-r-[15px] border-t-[30px] border-l-transparent border-r-transparent border-t-indigo-600 drop-shadow-md" />
      <canvas
        ref={canvasRef}
        width={canvasSize}
        height={canvasSize}
        className="rounded-full shadow-2xl bg-white border-4 border-white"
      />
    </div>
  );
}

