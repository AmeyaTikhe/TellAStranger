"use client";

import React, { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import GratitudeJarVisual from "@/components/GratitudeJarVisual";
import AuthModal from "@/components/AuthModal";
import { SafeUser } from "@/lib/auth";
import { Heart, Sparkles, ArrowLeft, Calendar } from "lucide-react";
import Link from "next/link";

export default function GratitudePage() {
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
    <div className="min-h-screen flex flex-col bg-[#F8F6F0]">
      <Navbar
        user={user}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={() => {
          fetch("/api/auth/logout", { method: "POST" });
          setUser(null);
        }}
      />

      <main className="grow max-w-4xl mx-auto px-4 sm:px-6 py-8 w-full">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-stone-800 transition mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Noticeboard
        </Link>

        {/* Header */}
        <div className="text-center max-w-xl mx-auto mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100/70 border border-rose-200/50 text-[11px] font-medium text-rose-900 mb-2">
            <Heart className="w-3 h-3 text-rose-600 fill-rose-500" />
            <span>Your Personal Gratitude Collection</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl text-stone-900 font-normal">
            The Gratitude Jar
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 mt-2 leading-relaxed">
            Every time a stranger reads a response you left on their note and feels touched, they place a quiet heart in your jar. This is not a leaderboard — just proof that your words mattered.
          </p>
        </div>

        {/* Glass Jar Visual */}
        <div className="bg-[#FAF8F5] border border-stone-200/80 rounded-2xl p-8 sticky-shadow max-w-md mx-auto flex flex-col items-center justify-center relative">
          <GratitudeJarVisual count={gratitudeData.count} size="lg" />

          <div className="mt-4 text-center">
            <span className="font-serif text-3xl font-medium text-stone-900 font-mono">
              {gratitudeData.count}
            </span>
            <p className="text-xs text-stone-500 uppercase tracking-wider font-medium mt-0.5">
              Accumulated Moments of Gratitude
            </p>
          </div>
        </div>

        {/* Moments Timeline */}
        <div className="mt-12 max-w-xl mx-auto">
          <h2 className="font-serif text-lg text-stone-900 font-medium mb-4 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-700" />
            <span>Appreciation Timeline</span>
          </h2>

          {isLoading ? (
            <div className="text-center py-6 text-xs text-stone-400">Loading your jar...</div>
          ) : gratitudeData.transactions.length === 0 ? (
            <div className="bg-white/60 border border-stone-200 rounded-xl p-6 text-center text-xs text-stone-500 leading-relaxed">
              No hearts collected yet. Browse the community wall, find a note that speaks to you, and leave a comforting response.
            </div>
          ) : (
            <div className="space-y-3">
              {gratitudeData.transactions.map((t) => (
                <div
                  key={t.id}
                  className="bg-white/80 border border-stone-200/80 rounded-lg p-3.5 text-xs text-stone-800 sticky-shadow flex items-start gap-3"
                >
                  <div className="p-2 bg-rose-50 text-rose-600 rounded-full shrink-0">
                    <Heart className="w-4 h-4 fill-rose-500" />
                  </div>
                  <div className="space-y-1 grow">
                    <div className="flex items-center justify-between text-stone-500 text-[11px]">
                      <span className="font-medium text-stone-700">Appreciation Received</span>
                      <span className="flex items-center gap-1 font-mono">
                        <Calendar className="w-3 h-3 text-stone-400" />
                        {new Date(t.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-stone-600 italic">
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
