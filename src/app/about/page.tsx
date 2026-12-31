"use client";

import React, { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import { SafeUser } from "@/lib/auth";
import { Feather, Heart, Shield, Lock, EyeOff, Sparkles, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function AboutPage() {
  const [user, setUser] = useState<SafeUser | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.user) setUser(d.user);
      });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-zinc-950 text-zinc-100">
      <Navbar
        user={user}
        onOpenAuth={() => {}}
        onLogout={() => {
          fetch("/api/auth/logout", { method: "POST" });
          setUser(null);
        }}
      />

      <main className="grow max-w-3xl mx-auto px-4 sm:px-6 py-8 w-full">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-100 transition mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Noticeboard
        </Link>

        {/* Philosophy Intro */}
        <div className="space-y-4 mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-300/20 text-[11px] font-medium text-amber-200">
            <Feather className="w-3 h-3 text-amber-300" />
            <span>Product Philosophy</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl text-zinc-50 font-normal leading-tight">
            Violets&amp;Blues
          </h1>
          <p className="font-serif text-zinc-300 text-base sm:text-lg leading-relaxed italic">
            &quot;A place you visit when you have something to say, but nobody specific to tell.&quot;
          </p>
        </div>

        {/* Core Principles */}
        <div className="bg-zinc-900/85 border border-zinc-800 rounded-2xl p-6 sm:p-8 sticky-shadow space-y-6 text-sm text-zinc-300 leading-relaxed mb-8">
          <div>
            <h2 className="font-serif text-lg text-zinc-50 font-medium mb-2 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-300" />
              1. The One-Time Interaction
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400">
              The entire platform is built around one-time interactions. You can leave exactly one response to a note. There are no reply threads, no direct messages, and no endless debates. One stranger shares, another responds with kindness, and both move on.
            </p>
          </div>

          <div>
            <h2 className="font-serif text-lg text-zinc-50 font-medium mb-2 flex items-center gap-2">
              <EyeOff className="w-4 h-4 text-amber-300" />
              2. True Anonymity Without Abuse
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400">
              Your public identity is strictly limited to your self-chosen Pen Name and Country. Your email or phone number is never shown, sold, or exposed. At the same time, we enforce backend rate-limiting, atomic validation, and human moderation to ensure anonymity is never weaponized for cruelty.
            </p>
          </div>

          <div>
            <h2 className="font-serif text-lg text-zinc-50 font-medium mb-2 flex items-center gap-2">
              <Heart className="w-4 h-4 text-rose-400" />
              3. Appreciation Over Algorithms
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400">
              There are no public like counts or viral popularity contests. If an author appreciates your response, they place a quiet heart in your personal Gratitude Jar. Only you see your jar; it exists purely to remind you that your words made someone feel heard.
            </p>
          </div>

          <div>
            <h2 className="font-serif text-lg text-zinc-50 font-medium mb-2 flex items-center gap-2">
              <Lock className="w-4 h-4 text-zinc-300" />
              4. Honest Privacy Disclosure
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400">
              We do not make false claims about &quot;zero data storage.&quot; To authenticate you safely, prevent spam bots, and retain your gratitude jar, we store minimum necessary session tokens and hashed identifiers. We do not run invasive behavioral tracking, display ads, or sell data. You can delete your account and all associated data at any time from your settings page.
            </p>
          </div>
        </div>

        {/* Community Guidelines */}
        <div className="bg-zinc-900/60 border border-zinc-800/90 rounded-xl p-6 text-xs text-zinc-400 space-y-3 leading-relaxed">
          <h3 className="font-semibold text-zinc-100 text-sm">Community Guidelines</h3>
          <ul className="list-disc list-inside space-y-1.5 pl-1">
            <li><strong className="text-zinc-200">Embrace vulnerability:</strong> You are welcome to talk about loneliness, grief, heartbreak, quiet joys, and personal struggles.</li>
            <li><strong className="text-zinc-200">Zero tolerance for hate:</strong> Harassment, threats, bullying, hate speech, and spam will result in immediate removal.</li>
            <li><strong className="text-zinc-200">Respect the quiet:</strong> Treat every note as a handwritten letter found on a bench. Respond with the same gentleness you would hope to receive.</li>
          </ul>
        </div>
      </main>
    </div>
  );
}
