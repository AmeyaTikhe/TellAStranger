"use client";

import React, { useEffect, useRef } from "react";

interface WaveLayer {
  baseRatio: number;
  currentRatio: number;
  targetRatio: number;
  minRatio: number;
  maxRatio: number;
  swellTimer: number;
  swellDuration: number;
  freq1: number;
  freq2: number;
  freq3: number;
  speed1: number;
  speed2: number;
  amp1: number;
  amp2: number;
  phase: number;
  topAlpha: number;
  bottomAlpha: number;
  rgb: string;
}

interface Particle {
  xNorm: number;
  size: number;
  baseAlpha: number;
  layerIndex: number;
  riseOffset: number;
  targetRiseOffset: number;
  riseSpeed: number;
  swayAmp: number;
  swaySpeed: number;
  phase: number;
  twinkleSpeed: number;
}

interface CalmWaveParticlesProps {
  dimmed?: boolean;
}

/**
 * Ambient ocean-inspired lighter-blue particle gradient wave canvas anchored at the bottom.
 * Continuously breathes upward and downward with randomized crest heights and gentle mist particles.
 */
export default function CalmWaveParticles({ dimmed = false }: CalmWaveParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    // 3 overlapping lighter-blue gradient wave sheets with independent randomized swell heights
    const waves: WaveLayer[] = [
      {
        baseRatio: 0.34,
        currentRatio: 0.34,
        targetRatio: 0.42,
        minRatio: 0.24,
        maxRatio: 0.56,
        swellTimer: 0,
        swellDuration: 6.5,
        freq1: 0.0022,
        freq2: 0.0049,
        freq3: 0.0011,
        speed1: 0.38,
        speed2: -0.26,
        amp1: 22,
        amp2: 11,
        phase: 0.4,
        topAlpha: 0.16,
        bottomAlpha: 0.32,
        rgb: "165, 214, 255",
      },
      {
        baseRatio: 0.27,
        currentRatio: 0.27,
        targetRatio: 0.36,
        minRatio: 0.18,
        maxRatio: 0.48,
        swellTimer: 2.2,
        swellDuration: 5.4,
        freq1: 0.0031,
        freq2: 0.0064,
        freq3: 0.0015,
        speed1: -0.45,
        speed2: 0.31,
        amp1: 18,
        amp2: 9,
        phase: 2.1,
        topAlpha: 0.22,
        bottomAlpha: 0.44,
        rgb: "194, 228, 255",
      },
      {
        baseRatio: 0.19,
        currentRatio: 0.19,
        targetRatio: 0.28,
        minRatio: 0.12,
        maxRatio: 0.39,
        swellTimer: 4.1,
        swellDuration: 4.8,
        freq1: 0.0039,
        freq2: 0.0078,
        freq3: 0.0019,
        speed1: 0.52,
        speed2: -0.35,
        amp1: 14,
        amp2: 7,
        phase: 4.3,
        topAlpha: 0.26,
        bottomAlpha: 0.54,
        rgb: "219, 240, 255",
      },
    ];

    // Luminous particle mist floating inside & above the wave crest
    const PARTICLE_COUNT = 160;
    const particles: Particle[] = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
      xNorm: Math.random(),
      size: 1.4 + Math.random() * 3.8,
      baseAlpha: 0.16 + Math.random() * 0.44,
      layerIndex: i % waves.length,
      riseOffset: (Math.random() - 0.35) * 90,
      targetRiseOffset: (Math.random() - 0.35) * 110,
      riseSpeed: 0.15 + Math.random() * 0.35,
      swayAmp: 6 + Math.random() * 18,
      swaySpeed: 0.25 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.6 + Math.random() * 1.1,
    }));

    function resize() {
      if (!canvas || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener("resize", resize);

    function getWaveY(wave: WaveLayer, x: number, t: number): number {
      const crestCenter = height * (1 - wave.currentRatio);
      // Organic multi-harmonic wave + subtle traveling amplitude modulation
      const primary = Math.sin(x * wave.freq1 + t * wave.speed1 + wave.phase) * wave.amp1;
      const secondary = Math.sin(x * wave.freq2 + t * wave.speed2 + wave.phase * 1.7) * wave.amp2;
      const drift =
        Math.sin(x * wave.freq3 + t * 0.22 + wave.phase * 0.6) * (wave.amp1 * 0.55);
      return crestCenter + primary + secondary + drift;
    }

    let lastTime = performance.now();
    let elapsed = 0;

    function render(now: number) {
      if (!ctx) return;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!document.hidden) {
        elapsed += dt;

        // Smoothly vary each wave's crest height toward randomized ocean swells
        for (const w of waves) {
          w.swellTimer += dt;
          if (w.swellTimer >= w.swellDuration) {
            w.swellTimer = 0;
            w.swellDuration = 4.2 + Math.random() * 4.5;
            w.targetRatio = w.minRatio + Math.random() * (w.maxRatio - w.minRatio);
          }
          // Gentle critical-damping ease toward target height
          w.currentRatio += (w.targetRatio - w.currentRatio) * Math.min(1, dt * 0.55);
        }

        ctx.clearRect(0, 0, width, height);

        // Soft ambient base glow at the very bottom
        const ambientGrad = ctx.createLinearGradient(0, height * 0.35, 0, height);
        ambientGrad.addColorStop(0, "rgba(150, 206, 255, 0)");
        ambientGrad.addColorStop(0.55, "rgba(166, 216, 255, 0.14)");
        ambientGrad.addColorStop(1, "rgba(214, 239, 255, 0.36)");
        ctx.fillStyle = ambientGrad;
        ctx.fillRect(0, 0, width, height);

        // Draw layered translucent wavy gradients
        const step = Math.max(8, Math.floor(width / 90));
        for (const w of waves) {
          let minY = height;
          ctx.beginPath();
          ctx.moveTo(0, height);

          for (let x = 0; x <= width + step; x += step) {
            const clampedX = Math.min(x, width);
            const y = getWaveY(w, clampedX, elapsed);
            if (y < minY) minY = y;
            ctx.lineTo(clampedX, y);
          }

          ctx.lineTo(width, height);
          ctx.closePath();

          const grad = ctx.createLinearGradient(0, Math.max(0, minY - 24), 0, height);
          grad.addColorStop(0, `rgba(${w.rgb}, 0.02)`);
          grad.addColorStop(0.22, `rgba(${w.rgb}, ${w.topAlpha})`);
          grad.addColorStop(1, `rgba(${w.rgb}, ${w.bottomAlpha})`);

          ctx.fillStyle = grad;
          ctx.fill();
        }

        // Draw soft glowing mist/foam particles rising and falling gently with the waves
        for (const p of particles) {
          const wave = waves[p.layerIndex];
          // Slowly pick randomized rise heights so particles breathe organically
          if (Math.abs(p.targetRiseOffset - p.riseOffset) < 2) {
            p.targetRiseOffset = -55 + Math.random() * 145;
          }
          p.riseOffset += (p.targetRiseOffset - p.riseOffset) * Math.min(1, dt * p.riseSpeed);

          const x =
            p.xNorm * width + Math.sin(elapsed * p.swaySpeed + p.phase) * p.swayAmp;
          const wrappedX = ((x % width) + width) % width;
          const surfaceY = getWaveY(wave, wrappedX, elapsed);
          const y = surfaceY + p.riseOffset + Math.sin(elapsed * 0.7 + p.phase) * 8;

          if (y < 6 || y > height + 10) continue;

          // Fade particles smoothly as they rise higher above the wave crest
          const heightFade = Math.max(0, Math.min(1, (y - 12) / (height * 0.45)));
          const twinkle = 0.65 + 0.35 * Math.sin(elapsed * p.twinkleSpeed + p.phase);
          const alpha = p.baseAlpha * heightFade * twinkle;
          if (alpha <= 0.01) continue;

          const glowRadius = p.size * 3.2;
          const rad = ctx.createRadialGradient(wrappedX, y, 0, wrappedX, y, glowRadius);
          rad.addColorStop(0, `rgba(232, 246, 255, ${alpha})`);
          rad.addColorStop(0.4, `rgba(186, 228, 255, ${alpha * 0.55})`);
          rad.addColorStop(1, "rgba(186, 228, 255, 0)");

          ctx.fillStyle = rad;
          ctx.beginPath();
          ctx.arc(wrappedX, y, glowRadius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      animationId = requestAnimationFrame(render);
    }

    animationId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`fixed inset-x-0 bottom-0 w-full h-[52vh] pointer-events-none z-0 transition-opacity duration-700 ease-in-out ${
        dimmed ? "opacity-25" : "opacity-100"
      }`}
    />
  );
}
