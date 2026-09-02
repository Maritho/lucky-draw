import React, { useRef, useEffect, useState } from 'react';
import { playTickSound } from '../utils';

interface WheelDrawProps {
  candidates: { id: string; name: string }[];
  isSpinning: boolean;
  winningId?: string | null;
  onSpinComplete: (winnerId: string) => void;
}

const sliceColors = [
  '#6366f1', '#ec4899', '#8b5cf6', '#14b8a6', 
  '#f59e0b', '#3b82f6', '#10b981', '#f43f5e',
  '#a855f7', '#06b6d4', '#eab308', '#06b6d4'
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

    // Use device pixel ratio for sharper rendering
    const dpr = window.devicePixelRatio || 1;
    // The CSS width/height
    const size = parseInt(canvas.style.width, 10);
    if (!size || size <= 10) return;

    // Setup canvas resolution
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    ctx.resetTransform();
    ctx.scale(dpr, dpr);

    const centerX = size / 2;
    const centerY = size / 2;
    const outerRadius = Math.max(1, size / 2 - 6);
    const innerRadius = Math.min(40, outerRadius * 0.25);

    ctx.clearRect(0, 0, size, size);

    if (candidates.length === 0) {
      // Empty state
      ctx.save();
      ctx.beginPath();
      ctx.arc(centerX, centerY, outerRadius, 0, 2 * Math.PI);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.font = 'bold 16px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('No Candidates', centerX, centerY - 20);
      ctx.restore();
      return;
    }

    const numSlices = candidates.length;
    const sliceAngle = (2 * Math.PI) / numSlices;

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(rotation);

    for (let i = 0; i < numSlices; i++) {
      const startAngle = i * sliceAngle;
      const endAngle = startAngle + sliceAngle;
      const color = sliceColors[i % sliceColors.length];

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, outerRadius, startAngle, endAngle);
      ctx.closePath();

      ctx.fillStyle = color;
      ctx.fill();

      // White borders for slices
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = numSlices > 60 ? 0.5 : 1.2;
      ctx.stroke();

      // Draw Text
      ctx.save();
      ctx.rotate(startAngle + sliceAngle / 2);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';

      // Adaptive Font Sizing
      let baseFontSize = 13;
      if (numSlices > 80) baseFontSize = Math.max(7, Math.min(10, size / 55));
      else if (numSlices > 50) baseFontSize = Math.max(8.5, Math.min(11, size / 48));
      else if (numSlices > 25) baseFontSize = Math.max(10, Math.min(12.5, size / 40));
      else baseFontSize = Math.max(11, Math.min(14, size / 35));

      ctx.font = `bold ${baseFontSize}px "Plus Jakarta Sans", sans-serif`;

      let text = candidates[i].name;
      const maxTextWidth = outerRadius - innerRadius - (size > 500 ? 18 : 12);
      
      if (ctx.measureText(text).width > maxTextWidth) {
        while (text.length > 2 && ctx.measureText(text + '..').width > maxTextWidth) {
          text = text.slice(0, -1);
        }
        text += '..';
      }

      ctx.fillText(text, outerRadius - (size > 500 ? 16 : 10), 0);
      ctx.restore();
    }

    // Outer Ring
    ctx.beginPath();
    ctx.arc(0, 0, outerRadius, 0, 2 * Math.PI);
    ctx.strokeStyle = '#4f46e5';
    ctx.lineWidth = size > 500 ? 6 : 4;
    ctx.stroke();

    ctx.restore();
  };

  useEffect(() => {
    drawWheel(rotationRef.current);
  }, [candidates, windowWidth]);

  useEffect(() => {
    if (isSpinning && candidates.length > 0) {
      const duration = 10000;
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
      const sliceRandomOffset = (Math.random() * 0.8 + 0.1) * arc;
      
      let targetRotationMod = (2 * Math.PI - (targetIndex * arc + sliceRandomOffset)) % (2 * Math.PI);
      if (targetRotationMod < 0) targetRotationMod += 2 * Math.PI;

      const currentRotationMod = initialRotation % (2 * Math.PI);
      
      let rotationDiff = targetRotationMod - currentRotationMod;
      if (rotationDiff < 0) rotationDiff += 2 * Math.PI;
      
      const extraSpins = Math.floor(10 + Math.random() * 10);
      const totalRotation = rotationDiff + extraSpins * 2 * Math.PI;
      
      let lastTickAngle = initialRotation;

      const animate = (time: number) => {
        const elapsed = time - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        const easeProgress = 1 - Math.pow(1 - progress, 3);
        
        rotationRef.current = initialRotation + totalRotation * easeProgress;
        drawWheel(rotationRef.current);

        if (rotationRef.current - lastTickAngle > arc) {
          playTickSound();
          lastTickAngle += arc;
        }

        if (progress < 1) {
          animationRef.current = requestAnimationFrame(animate);
        } else {
          const normalizedRotation = rotationRef.current % (2 * Math.PI);
          let arrowAngle = (2 * Math.PI - normalizedRotation) % (2 * Math.PI);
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

  // Maximize based on available screen bounds minus margins and sidebar
  // This helps ensure it fills the viewport effectively
  const sidebarWidth = typeof window !== 'undefined' && window.innerWidth >= 1024 ? 320 : 320; // Currently w-80 is always 320
  const availableWidth = windowWidth - sidebarWidth - 60; // 60 for padding
  const canvasSize = Math.max(220, Math.min(
    availableWidth,
    typeof window !== 'undefined' ? window.innerHeight - 32 : 1200,
    1600 // max bounding limit
  ));

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center min-h-[420px]">
      
      {/* Background Decorative Glows */}
      <div className="absolute top-1/2 left-1/2 -translate-x-[150%] -translate-y-1/2 w-80 h-80 bg-indigo-400/15 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute top-1/2 left-1/2 translate-x-[50%] -translate-y-1/2 w-80 h-80 bg-pink-400/15 rounded-full blur-3xl pointer-events-none"></div>

      <div 
        className="relative flex items-center justify-center drop-shadow-[0_20px_30px_rgba(99,102,241,0.2)] my-auto"
        style={{ width: `${canvasSize}px`, height: `${canvasSize}px` }}
      >
        
        {/* Pointer Arrow (Right Center) */}
        <div className="absolute top-1/2 -right-3 sm:-right-5 z-20 -translate-y-1/2 drop-shadow-[0_4px_6px_rgba(0,0,0,0.15)] flex flex-row items-center">
          <div 
            className="w-8 h-6 sm:w-10 sm:h-8 bg-gradient-to-l from-amber-300 to-amber-500"
            style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 50%)' }}
          ></div>
        </div>

        {/* Canvas */}
        <canvas
          ref={canvasRef}
          style={{ width: `${canvasSize}px`, height: `${canvasSize}px` }}
          className="rounded-full transition-transform duration-100"
        />
      </div>
    </div>
  );
}
