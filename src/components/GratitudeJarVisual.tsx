"use client";

import React, { useEffect, useRef } from "react";
import { Heart } from "lucide-react";

interface GratitudeJarVisualProps {
  count: number;
  size?: "sm" | "md" | "lg";
  spotlight?: boolean;
}

interface LeafSlotState {
  active: boolean;
  elapsed: number;
  duration: number;
  startX: number;
  startY: number;
  fallDist: number;
  swayAmp: number;
  swayFreq: number;
  swayPhase: number;
  baseScale: number;
  peakOpacity: number;
}

const PASTEL_HEARTS = [
  { fill: "#fbcfe8", glow: "rgba(251, 207, 232, 0.85)" },
  { fill: "#f9a8d4", glow: "rgba(249, 168, 212, 0.85)" },
  { fill: "#fda4af", glow: "rgba(253, 164, 175, 0.82)" },
  { fill: "#f5b8dc", glow: "rgba(245, 184, 220, 0.85)" },
  { fill: "#fbcfe8", glow: "rgba(251, 207, 232, 0.85)" },
  { fill: "#f9a8d4", glow: "rgba(249, 168, 212, 0.85)" },
  { fill: "#fda4af", glow: "rgba(253, 164, 175, 0.82)" },
  { fill: "#f5b8dc", glow: "rgba(245, 184, 220, 0.85)" },
];

export default function GratitudeJarVisual({
  count,
  size = "md",
  spotlight = false,
}: GratitudeJarVisualProps) {
  const leafContainerRef = useRef<HTMLDivElement>(null);
  const leafNodeRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Determine heart count for visual display (capped between 0 and 15 hearts inside the jar)
  const displayHearts = Math.min(15, count);

  const containerDimensions = {
    sm: "w-24 h-32",
    md: "w-44 h-56",
    lg: "w-56 h-72",
  }[size];

  // Continuous, non-batched leaf-fall particle spawner inside the bottle
  useEffect(() => {
    const container = leafContainerRef.current;
    if (!container) return;

    const POOL_SIZE = PASTEL_HEARTS.length;
    // Stratified horizontal lanes across the upper/mid jar so 3-4 hearts stay unclustered without reaching edges
    const LANES = [0.24, 0.41, 0.59, 0.76];
    const recentLanes: number[] = [];

    function pickLane(): number {
      const available = LANES.map((_, idx) => idx).filter((idx) => !recentLanes.includes(idx));
      const pool = available.length > 0 ? available : [0, 1, 2, 3];
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      recentLanes.push(chosen);
      if (recentLanes.length > 2) recentLanes.shift();
      return chosen;
    }

    function makeLeaf(initialProgress = 0, forcedLane?: number): LeafSlotState {
      const boxW = container?.clientWidth || 140;
      const boxH = container?.clientHeight || 170;
      const laneIdx = forcedLane !== undefined ? forcedLane : pickLane();
      const laneFraction = LANES[laneIdx] + (Math.random() - 0.5) * 0.08;
      const centerX = Math.max(16, Math.min(boxW - 16, boxW * laneFraction));
      const duration = 13.5 + Math.random() * 4.5; // Slow, calm 13.5s - 18s descent
      const startY = boxH * (0.03 + Math.random() * 0.08);
      const fallDist = boxH * (0.52 + Math.random() * 0.14); // Keep descent in upper-to-mid jar

      return {
        active: true,
        elapsed: initialProgress * duration,
        duration,
        startX: centerX - 10, // Center the 20px heart icon on its horizontal lane
        startY,
        fallDist,
        swayAmp: 3.5 + Math.random() * 3.5, // Narrow, gentle leaf flutter
        swayFreq: 0.55 + Math.random() * 0.35,
        swayPhase: Math.random() * Math.PI * 2,
        baseScale: 0.90 + Math.random() * 0.22,
        peakOpacity: 0.88,
      };
    }

    const slots: LeafSlotState[] = Array.from({ length: POOL_SIZE }, (_, idx) => {
      // Pre-seed 3 staggered hearts in distinct lanes so they never cluster in one spot
      if (idx === 0) return makeLeaf(0.16, 0);
      if (idx === 1) return makeLeaf(0.46, 3);
      if (idx === 2) return makeLeaf(0.74, 1);
      return {
        active: false,
        elapsed: 0,
        duration: 14,
        startX: 0,
        startY: 0,
        fallDist: 90,
        swayAmp: 5,
        swayFreq: 0.7,
        swayPhase: 0,
        baseScale: 1,
        peakOpacity: 0.88,
      };
    });

    // Randomize each individual spawn interval (no synchronized batches)
    let spawnTimer = 2.0 + Math.random() * 2.0;
    let animId = 0;
    let lastTime = performance.now();

    function tick(now: number) {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!document.hidden) {
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          const freeIdx = slots.findIndex((s) => !s.active);
          if (freeIdx !== -1) {
            slots[freeIdx] = makeLeaf(0);
          }
          spawnTimer = 2.6 + Math.random() * 2.4; // Next single heart in ~2.6s - 5.0s
        }

        for (let i = 0; i < POOL_SIZE; i++) {
          const s = slots[i];
          const el = leafNodeRefs.current[i];
          if (!el) continue;

          if (!s.active) {
            el.style.opacity = "0";
            continue;
          }

          s.elapsed += dt;
          const p = s.elapsed / s.duration;
          if (p >= 1) {
            s.active = false;
            el.style.opacity = "0";
            continue;
          }

          // Smooth fade-in and fade-out scaled by depth
          let opacity = s.peakOpacity;
          if (p < 0.16) {
            opacity = (p / 0.16) * s.peakOpacity;
          } else if (p > 0.74) {
            opacity = ((1 - p) / 0.26) * s.peakOpacity;
          }

          // Subtle falling-leaf pendulum sway & tilt into direction of horizontal glide
          const swayAngle = s.elapsed * s.swayFreq + s.swayPhase;
          const dx = Math.sin(swayAngle) * s.swayAmp;
          const dy = s.fallDist * p;
          const tiltDeg = Math.cos(swayAngle) * 12;
          const scale = s.baseScale * (0.82 + 0.18 * Math.sin(Math.min(1, p / 0.25) * (Math.PI / 2)));

          el.style.opacity = opacity.toFixed(3);
          el.style.transform = `translate3d(${(s.startX + dx).toFixed(1)}px, ${(s.startY + dy).toFixed(1)}px, 0) rotate(${tiltDeg.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        }
      }

      animId = requestAnimationFrame(tick);
    }

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, []);

  // Random offset generator for organic floating hearts inside the jar
  const heartPositions = [
    { bottom: "16%", left: "30%", rot: "-12deg", delay: "0s", scale: "0.9" },
    { bottom: "20%", left: "55%", rot: "15deg", delay: "0.4s", scale: "1.1" },
    { bottom: "28%", left: "40%", rot: "5deg", delay: "0.8s", scale: "1.0" },
    { bottom: "35%", left: "25%", rot: "-20deg", delay: "1.2s", scale: "0.85" },
    { bottom: "40%", left: "60%", rot: "22deg", delay: "0.6s", scale: "1.05" },
    { bottom: "48%", left: "38%", rot: "-8deg", delay: "1.5s", scale: "0.95" },
    { bottom: "52%", left: "50%", rot: "10deg", delay: "0.2s", scale: "1.0" },
    { bottom: "60%", left: "32%", rot: "-16deg", delay: "1.1s", scale: "0.9" },
    { bottom: "65%", left: "58%", rot: "18deg", delay: "0.7s", scale: "1.0" },
    { bottom: "72%", left: "44%", rot: "3deg", delay: "1.4s", scale: "0.85" },
    { bottom: "22%", left: "20%", rot: "8deg", delay: "0.9s", scale: "0.8" },
    { bottom: "45%", left: "22%", rot: "-14deg", delay: "0.3s", scale: "1.0" },
    { bottom: "32%", left: "68%", rot: "16deg", delay: "1.3s", scale: "0.9" },
    { bottom: "58%", left: "64%", rot: "-10deg", delay: "0.5s", scale: "0.95" },
    { bottom: "70%", left: "28%", rot: "12deg", delay: "1.6s", scale: "0.8" },
  ];

  return (
    <div className={`relative ${containerDimensions} flex items-center justify-center select-none`}>
      {/* Glass Jar SVG Silhouette (muted smoked greyish-white glass + seamless soft SVG contact shadow) */}
      <svg
        viewBox="0 0 160 212"
        className="relative z-10 w-full h-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Soft, realistic radial contact shadow directly beneath the glass base */}
          <radialGradient id="jarBaseContactShadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(10, 10, 2, 0.58)" />
            <stop offset="48%" stopColor="rgba(14, 14, 2, 0.34)" />
            <stop offset="80%" stopColor="rgba(18, 18, 2, 0.10)" />
            <stop offset="100%" stopColor="rgba(18, 18, 2, 0)" />
          </radialGradient>
          {/* Subtle warm glass caustic light passing through the jar onto the floor center */}
          <radialGradient id="jarGlassCaustic" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(255, 224, 110, 0.22)" />
            <stop offset="65%" stopColor="rgba(255, 213, 0, 0.06)" />
            <stop offset="100%" stopColor="rgba(255, 213, 0, 0)" />
          </radialGradient>
        </defs>

        {/* Realistic Grounded Contact Shadow flush beneath the flat jar base (y = 197) */}
        {spotlight && (
          <>
            <ellipse cx="80" cy="199" rx="54" ry="6.5" fill="url(#jarBaseContactShadow)" />
            <ellipse cx="80" cy="196.5" rx="36" ry="3.5" fill="url(#jarGlassCaustic)" />
          </>
        )}

        {/* Wooden Cork Lid */}
        <path
          d="M50 20 C50 15 54 12 58 12 L102 12 C106 12 110 15 110 20 L111 32 L49 32 Z"
          fill={spotlight ? "#8C7B60" : "#D4B996"}
          stroke={spotlight ? "#6E5F49" : "#B59A75"}
          strokeWidth="2"
        />
        {/* Cork texture lines */}
        <line
          x1="57"
          y1="20"
          x2="103"
          y2="20"
          stroke={spotlight ? "#76674F" : "#C2A57F"}
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        <line
          x1="54"
          y1="26"
          x2="106"
          y2="26"
          stroke={spotlight ? "#76674F" : "#C2A57F"}
          strokeWidth="1"
          strokeDasharray="4 2"
        />

        {/* Jar Lip */}
        <rect
          x="44"
          y="32"
          width="72"
          height="9"
          rx="4.5"
          fill={spotlight ? "rgba(212, 212, 216, 0.16)" : "rgba(255, 255, 255, 0.7)"}
          stroke={spotlight ? "rgba(212, 212, 216, 0.42)" : "#D8D2C6"}
          strokeWidth="2"
        />

        {/* Jar Neck */}
        <path
          d="M49 41 L44 58 L116 58 L111 41 Z"
          fill={spotlight ? "rgba(212, 212, 216, 0.08)" : "rgba(255, 255, 255, 0.4)"}
        />

        {/* Jar Body — Classic Flat-Base Apothecary Glass Silhouette */}
        <path
          d="M44 58 C31 66 24 78 24 94 C24 128 25 154 27 174 C28 190 33 197 46 197 Q80 198.5 114 197 C127 197 132 190 133 174 C135 154 136 128 136 94 C136 78 129 66 116 58 Z"
          fill={spotlight ? "rgba(220, 222, 226, 0.09)" : "rgba(255, 255, 255, 0.45)"}
          stroke={spotlight ? "rgba(212, 212, 218, 0.38)" : "#D0C9BD"}
          strokeWidth="2"
        />

        {/* Subtle Muted Glass Light Highlights / Reflection */}
        <path
          d="M33 88 C31 116 32 152 35 177"
          stroke={spotlight ? "rgba(255, 255, 255, 0.28)" : "rgba(255, 255, 255, 0.85)"}
          strokeWidth={spotlight ? "2.5" : "4"}
          strokeLinecap="round"
        />
        <path
          d="M127 94 C128 118 127 152 124 176"
          stroke={spotlight ? "rgba(255, 255, 255, 0.14)" : "rgba(255, 255, 255, 0.4)"}
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Flat Grounded Thick-Glass Base Rim */}
        <path
          d="M31 186 C33 193 38 195.5 48 195.5 L112 195.5 C122 195.5 127 193 129 186 C125 190.5 120 191.5 112 191.5 L48 191.5 C40 191.5 35 190.5 31 186 Z"
          fill={spotlight ? "rgba(212, 212, 216, 0.15)" : "rgba(254, 226, 226, 0.48)"}
        />
      </svg>

      {/* Borderless Glowy Pastel Pink Hearts in Upper/Mid Jar Without Clustering */}
      <div
        ref={leafContainerRef}
        aria-hidden="true"
        className="absolute z-10 top-[29%] bottom-[8%] left-[18%] right-[18%] overflow-hidden pointer-events-none"
      >
        {PASTEL_HEARTS.map((h, i) => (
          <div
            key={`leaf-${i}`}
            ref={(el) => {
              leafNodeRefs.current[i] = el;
            }}
            className="absolute top-0 left-0 will-change-transform"
            style={{ opacity: 0 }}
          >
            <Heart
              className="w-5 h-5"
              strokeWidth={0}
              style={{
                stroke: "none",
                fill: h.fill,
                filter: `drop-shadow(0 0 7px ${h.glow}) drop-shadow(0 0 16px ${h.glow})`,
              }}
            />
          </div>
        ))}
      </div>

      {/* Floating Animated Hearts inside the Jar */}
      {count > 0 &&
        heartPositions.slice(0, displayHearts).map((pos, idx) => (
          <div
            key={idx}
            className="absolute transition-all duration-700 pointer-events-none"
            style={{
              bottom: pos.bottom,
              left: pos.left,
              transform: `rotate(${pos.rot}) scale(${pos.scale})`,
              animation: `pulse 3s ease-in-out infinite ${pos.delay}`,
            }}
          >
            <Heart
              className="w-5 h-5 text-rose-500 fill-rose-400 drop-shadow-xs"
              style={{ filter: "drop-shadow(0 2px 4px rgba(244, 63, 94, 0.25))" }}
            />
          </div>
        ))}
    </div>
  );
}
