"use client";

import React from "react";
import { Heart } from "lucide-react";

interface GratitudeJarVisualProps {
  count: number;
  size?: "sm" | "md" | "lg";
}

export default function GratitudeJarVisual({
  count,
  size = "md",
}: GratitudeJarVisualProps) {
  // Determine heart count for visual display (capped between 0 and 15 hearts inside the jar)
  const displayHearts = Math.min(15, count);

  const containerDimensions = {
    sm: "w-24 h-32",
    md: "w-44 h-56",
    lg: "w-56 h-72",
  }[size];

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
      {/* Glass Jar SVG Silhouette */}
      <svg
        viewBox="0 0 160 210"
        className="w-full h-full drop-shadow-md"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Wooden Cork Lid */}
        <path
          d="M48 20 C48 16 52 12 56 12 L104 12 C108 12 112 16 112 20 L114 32 L46 32 Z"
          fill="#D4B996"
          stroke="#B59A75"
          strokeWidth="2"
        />
        {/* Cork texture lines */}
        <line x1="56" y1="20" x2="104" y2="20" stroke="#C2A57F" strokeWidth="1" strokeDasharray="3 3" />
        <line x1="52" y1="26" x2="108" y2="26" stroke="#C2A57F" strokeWidth="1" strokeDasharray="4 2" />

        {/* Jar Lip */}
        <rect
          x="42"
          y="32"
          width="76"
          height="10"
          rx="5"
          fill="rgba(255, 255, 255, 0.7)"
          stroke="#D8D2C6"
          strokeWidth="2"
        />

        {/* Jar Neck */}
        <path d="M47 42 L42 60 L118 60 L113 42 Z" fill="rgba(255, 255, 255, 0.4)" />

        {/* Jar Body */}
        <path
          d="M42 60 C32 70 24 95 24 135 C24 180 34 200 80 200 C126 200 136 180 136 135 C136 95 128 70 118 60 Z"
          fill="rgba(255, 255, 255, 0.45)"
          stroke="#D0C9BD"
          strokeWidth="2.5"
        />

        {/* Glass Light Highlights / Reflection */}
        <path
          d="M32 90 C30 115 31 160 40 185"
          stroke="rgba(255, 255, 255, 0.85)"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M128 100 C130 120 129 155 124 175"
          stroke="rgba(255, 255, 255, 0.4)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Subtle Warm Base Glow */}
        <ellipse cx="80" cy="188" rx="42" ry="8" fill="rgba(254, 226, 226, 0.5)" />
      </svg>

      {/* Floating Animated Hearts inside the Jar */}
      {count === 0 ? (
        <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
          <p className="text-[11px] text-stone-400 font-sans italic pt-10">
            Waiting for your first warm appreciation...
          </p>
        </div>
      ) : (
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
        ))
      )}
    </div>
  );
}
