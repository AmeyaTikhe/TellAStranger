"use client";

import React, { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import { SafeUser } from "@/lib/auth";
import { HeartHandshake, Phone, ExternalLink, ArrowLeft, ShieldAlert } from "lucide-react";
import Link from "next/link";

export default function ResourcesPage() {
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

      <main className="grow max-w-4xl mx-auto px-4 sm:px-6 py-8 w-full">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-100 transition mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Noticeboard
        </Link>

        {/* Header */}
        <div className="mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-[11px] font-medium text-zinc-300 mb-3">
            <HeartHandshake className="w-3.5 h-3.5 text-zinc-400" />
            <span>Support & Immediate Care</span>
          </div>
          <h1 className="font-sans text-2xl sm:text-3xl text-zinc-50 font-semibold tracking-tight">
            Mental Health & Crisis Resources
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-2 leading-relaxed max-w-2xl">
            Violets&amp;Blues is a quiet community message board for anonymous human connection. It is not an emergency response service or crisis counseling platform. If you or someone you know is in immediate danger or struggling with overwhelming emotions, please reach out to these free, confidential helplines.
          </p>
        </div>

        {/* Country Sections */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* INDIA */}
          <div className="bg-zinc-900/85 border border-zinc-800 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5 pb-1">
              <span className="text-xl grayscale-[20%]">🇮🇳</span>
              <div>
                <h3 className="font-semibold text-zinc-100 text-sm">India</h3>
                <p className="text-[11px] text-zinc-400">Government & National Helplines</p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-3.5 bg-zinc-950/75 rounded-xl border border-zinc-800/80 transition hover:border-zinc-700">
                <div className="font-semibold text-zinc-100">Tele-MANAS (Govt. of India)</div>
                <div className="text-zinc-400 text-[11px] mt-0.5">24/7 Free Comprehensive Mental Health Service (Multiple Languages)</div>
                <div className="mt-2.5 inline-flex flex-wrap items-center gap-2 px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-500/35 text-emerald-300 font-semibold">
                  <Phone className="w-3.5 h-3.5" />
                  <a href="tel:14416" className="hover:underline">14416</a>
                  <span className="text-emerald-600">|</span>
                  <a href="tel:18008914416" className="hover:underline">1800 891 4416</a>
                </div>
              </div>

              <div className="p-3.5 bg-zinc-950/75 rounded-xl border border-zinc-800/80 transition hover:border-zinc-700">
                <div className="font-semibold text-zinc-100">Kiran Helpline (Ministry of Social Justice)</div>
                <div className="text-zinc-400 text-[11px] mt-0.5">24/7 Mental Health Rehabilitation Helpline</div>
                <div className="mt-2.5 inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-500/35 text-emerald-300 font-semibold">
                  <Phone className="w-3.5 h-3.5" />
                  <a href="tel:18005990019" className="hover:underline">1800-599-0019</a>
                </div>
              </div>
            </div>
          </div>

          {/* USA & CANADA */}
          <div className="bg-zinc-900/85 border border-zinc-800 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5 pb-1">
              <span className="text-xl grayscale-[20%]">🇺🇸 🇨🇦</span>
              <div>
                <h3 className="font-semibold text-zinc-100 text-sm">United States & Canada</h3>
                <p className="text-[11px] text-zinc-400">National Suicide & Crisis Lifeline</p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-3.5 bg-zinc-950/75 rounded-xl border border-zinc-800/80 transition hover:border-zinc-700">
                <div className="font-semibold text-zinc-100">988 Suicide & Crisis Lifeline</div>
                <div className="text-zinc-400 text-[11px] mt-0.5">24/7 Free & Confidential Support via Call or Text</div>
                <div className="mt-2.5 inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-500/35 text-emerald-300 font-semibold">
                  <Phone className="w-3.5 h-3.5" />
                  <a href="tel:988" className="hover:underline">Dial or Text 988</a>
                </div>
              </div>

              <div className="p-3.5 bg-zinc-950/75 rounded-xl border border-zinc-800/80 transition hover:border-zinc-700">
                <div className="font-semibold text-zinc-100">The Trevor Project (LGBTQ+ Youth)</div>
                <div className="text-zinc-400 text-[11px] mt-0.5">24/7 Free Crisis Counseling</div>
                <div className="mt-2.5 inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-500/35 text-emerald-300 font-semibold">
                  <Phone className="w-3.5 h-3.5" />
                  <a href="tel:18664887386" className="hover:underline">1-866-488-7386</a>
                </div>
              </div>
            </div>
          </div>

          {/* UK & IRELAND */}
          <div className="bg-zinc-900/85 border border-zinc-800 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5 pb-1">
              <span className="text-xl grayscale-[20%]">🇬🇧 🇮🇪</span>
              <div>
                <h3 className="font-semibold text-zinc-100 text-sm">UK & Ireland</h3>
                <p className="text-[11px] text-zinc-400">National Support Services</p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-3.5 bg-zinc-950/75 rounded-xl border border-zinc-800/80 transition hover:border-zinc-700">
                <div className="font-semibold text-zinc-100">Samaritans</div>
                <div className="text-zinc-400 text-[11px] mt-0.5">24 hours a day, 365 days a year</div>
                <div className="mt-2.5 inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-500/35 text-emerald-300 font-semibold">
                  <Phone className="w-3.5 h-3.5" />
                  <a href="tel:116123" className="hover:underline">116 123 (UK & ROI)</a>
                </div>
              </div>
            </div>
          </div>

          {/* INTERNATIONAL */}
          <div className="bg-zinc-900/85 border border-zinc-800 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5 pb-1">
              <span className="text-xl grayscale-[20%]">🌍</span>
              <div>
                <h3 className="font-semibold text-zinc-100 text-sm">International & Other Countries</h3>
                <p className="text-[11px] text-zinc-400">Worldwide Directories</p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-3.5 bg-zinc-950/75 rounded-xl border border-zinc-800/80 transition hover:border-zinc-700">
                <div className="font-semibold text-zinc-100">Befrienders Worldwide</div>
                <div className="text-zinc-400 text-[11px] mt-0.5">Find emotional support in 32+ countries</div>
                <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-500/35 text-emerald-300 font-semibold">
                  <ExternalLink className="w-3.5 h-3.5" />
                  <a href="https://www.befrienders.org" target="_blank" rel="noopener noreferrer" className="hover:underline">
                    www.befrienders.org
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="mt-8 p-4 bg-zinc-900/90 rounded-2xl border border-zinc-800 text-xs text-zinc-400 flex items-start gap-2.5 leading-relaxed">
          <ShieldAlert className="w-4 h-4 text-zinc-300 shrink-0 mt-0.5" />
          <span>
            <strong className="text-zinc-100">Important notice:</strong> If you are in immediate physical danger or medical emergency, please call your local emergency service (such as <span className="font-semibold text-zinc-100">112</span> in India/Europe, <span className="font-semibold text-zinc-100">911</span> in the USA/Canada, or <span className="font-semibold text-zinc-100">999</span> in the UK).
          </span>
        </div>
      </main>
    </div>
  );
}
