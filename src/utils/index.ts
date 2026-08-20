import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();

export function playTickSound() {
  if (audioCtx.state === 'suspended') audioCtx.resume();

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(800, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(300, audioCtx.currentTime + 0.05);

  gain.gain.setValueAtTime(0.5, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start();
  osc.stop(audioCtx.currentTime + 0.05);
}

export function playWinSound() {
  if (audioCtx.state === 'suspended') audioCtx.resume();

  // Simple fanfare
  const frequencies = [440, 554, 659, 880];
  const startTime = audioCtx.currentTime;

  frequencies.forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, startTime + i * 0.15);

    gain.gain.setValueAtTime(0, startTime + i * 0.15);
    gain.gain.linearRampToValueAtTime(0.2, startTime + i * 0.15 + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.01, startTime + i * 0.15 + 0.5);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(startTime + i * 0.15);
    osc.stop(startTime + i * 0.15 + 0.5);
  });
}
