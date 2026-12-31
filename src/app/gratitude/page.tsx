"use client";

import React, { useEffect, useState, useRef } from "react";
import Navbar from "@/components/Navbar";
import GratitudeJarVisual from "@/components/GratitudeJarVisual";
import GratitudeSpotlight from "@/components/GratitudeSpotlight";
import AuthModal from "@/components/AuthModal";
import { SafeUser } from "@/lib/auth";
import { Heart, Sparkles, ArrowLeft, Calendar } from "lucide-react";
import Link from "next/link";

export default function GratitudePage() {
  const jarStageRef = useRef<HTMLDivElement>(null);
  const [user, setUser] = useState<SafeUser | null>(null);
  const [gratitudeData, setGratitudeData] = useState<{ count: number; transactions: any[]; isGuest: boolean }>({
    count: 0,
    transactions: [],
    isGuest: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  useEffect(() => {
    fetchSession();
  }, []);

  async function fetchSession() {
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      if (res.ok && data.user) {
        setUser(data.user);
        fetchGratitude();
      } else {
        setIsLoading(false);
      }
    } catch {
      setIsLoading(false);
    }
  }

  async function fetchGratitude() {
    try {
      const res = await fetch("/api/gratitude");
      const data = await res.json();
      if (res.ok) {
        setGratitudeData(data);
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div style={{ backgroundColor: "#1D1D00" }} className="relative min-h-screen flex flex-col text-amber-50 overflow-x-hidden">
      {/* Grainy Volumetric Stage Spotlight + Calm Streetlight Dust Motes */}
      <GratitudeSpotlight jarContainerRef={jarStageRef} />

      {/* Floating Top Options Bar (merged seamlessly with #1D1D00) */}
      <Navbar
        user={user}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={() => {
          fetch("/api/auth/logout", { method: "POST" });
          setUser(null);
        }}
      />

      <main className="relative z-10 grow max-w-4xl mx-auto px-4 sm:px-6 py-8 w-full">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-100/65 hover:text-amber-50 transition mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Noticeboard
        </Link>

        {/* Header */}
        <div className="text-center max-w-xl mx-auto mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-300/10 border border-amber-200/20 text-[11px] font-medium text-amber-100 mb-3">
            <Heart className="w-3 h-3 text-[#ffd500] fill-[#ffd500]" />
            <span>Your Personal Gratitude Collection</span>
          </div>
          <h1 className="font-sans text-2xl sm:text-3xl text-white font-semibold tracking-tight">
            The Gratitude Jar
          </h1>
          <p className="text-xs sm:text-sm text-amber-50/75 mt-2 leading-relaxed">
            Every time a stranger reads a response you left on their note and feels touched, they place a quiet heart in your jar. This is not a leaderboard — just proof that your words mattered.
          </p>
        </div>

        {/* Spotlighted Glass Jar (no square box around the jar) */}
        <div className="relative max-w-md mx-auto py-4 flex flex-col items-center justify-center">
          <div ref={jarStageRef} className="relative z-10">
            <GratitudeJarVisual count={gratitudeData.count} size="lg" spotlight={true} />
          </div>

          <div className="relative z-10 mt-6 text-center">
            <span className="font-sans text-4xl font-semibold text-[#ffd500] font-mono drop-shadow-[0_2px_10px_rgba(255,213,0,0.3)]">
              {gratitudeData.count}
            </span>
            <p className="text-xs text-amber-100/70 uppercase tracking-wider font-medium mt-1">
              Accumulated Moments of Gratitude
            </p>
          </div>
        </div>

        {/* Moments Timeline */}
        <div className="mt-12 max-w-xl mx-auto">
          <h2 className="font-sans text-lg text-white font-semibold mb-4 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#ffd500]" />
            <span>Appreciation Timeline</span>
          </h2>

          {isLoading ? (
            <div className="text-center py-6 text-xs text-amber-100/50">Loading your jar...</div>
          ) : gratitudeData.transactions.length === 0 ? (
            <div className="bg-white/[0.05] border border-white/10 backdrop-blur-xs rounded-2xl p-6 text-center text-xs text-amber-100/70 leading-relaxed">
              No hearts collected yet. Browse the community wall, find a note that speaks to you, and leave a comforting response.
            </div>
          ) : (
            <div className="space-y-3">
              {gratitudeData.transactions.map((t) => (
                <div
                  key={t.id}
                  className="bg-white/[0.06] border border-white/12 backdrop-blur-xs rounded-xl p-3.5 text-xs text-amber-50 flex items-start gap-3"
                >
                  <div className="p-2 bg-rose-500/20 text-rose-300 rounded-full shrink-0">
                    <Heart className="w-4 h-4 fill-rose-400" />
                  </div>
                  <div className="space-y-1 grow">
                    <div className="flex items-center justify-between text-amber-100/60 text-[11px]">
                      <span className="font-medium text-amber-50">Appreciation Received</span>
                      <span className="flex items-center gap-1 font-mono">
                        <Calendar className="w-3 h-3 text-amber-100/50" />
                        {new Date(t.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-amber-100/80 italic">
                      &quot;{t.noteSnippet}&quot;
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={(newUser) => {
          setUser(newUser);
          fetchGratitude();
        }}
      />
    </div>
  );
}
