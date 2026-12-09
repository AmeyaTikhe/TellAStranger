"use client";

import React from "react";
import { HeartHandshake, Phone, ExternalLink, X } from "lucide-react";

interface CrisisBannerProps {
  onClose?: () => void;
  compact?: boolean;
}

export default function CrisisBanner({ onClose, compact = false }: CrisisBannerProps) {
  return (
    <div className="bg-amber-50 border border-amber-200 text-stone-800 rounded-lg p-4 my-4 sticky-shadow relative transition-all">
      {onClose && (
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-stone-400 hover:text-stone-700 transition"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      <div className="flex items-start gap-3">
        <div className="p-2 bg-amber-100 rounded-full text-amber-800 shrink-0 mt-0.5">
          <HeartHandshake className="w-5 h-5" />
        </div>
        <div className="space-y-2 text-sm leading-relaxed pr-6">
          <h4 className="font-medium text-stone-900 flex items-center gap-2">
            You don&apos;t have to carry this alone
          </h4>
          <p className="text-stone-600 text-xs sm:text-sm">
            If you are going through an overwhelming moment, struggling with self-harm, or feeling like giving up, please know there are trained, caring people ready to listen right now for free and confidentially.
          </p>

          {!compact && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
              {/* India */}
              <div className="bg-white/80 border border-amber-200/60 p-2.5 rounded text-xs flex flex-col justify-between">
                <div>
                  <div className="font-semibold text-stone-800 flex items-center gap-1.5">
                    <span>🇮🇳</span> India — Tele-MANAS
                  </div>
                  <div className="text-stone-600 mt-0.5">Government of India 24/7 Mental Health Helpline</div>
                </div>
                <div className="mt-2 flex items-center gap-2 text-emerald-800 font-medium">
                  <Phone className="w-3.5 h-3.5" />
                  <a href="tel:14416" className="hover:underline">14416</a>
                  <span className="text-stone-300">|</span>
                  <a href="tel:18008914416" className="hover:underline text-[11px]">1800 891 4416</a>
                </div>
              </div>

              {/* USA / Canada */}
              <div className="bg-white/80 border border-amber-200/60 p-2.5 rounded text-xs flex flex-col justify-between">
                <div>
                  <div className="font-semibold text-stone-800 flex items-center gap-1.5">
                    <span>🇺🇸 🇨🇦</span> US & Canada — 988 Lifeline
                  </div>
                  <div className="text-stone-600 mt-0.5">24/7 Free Suicide & Crisis Lifeline</div>
                </div>
                <div className="mt-2 flex items-center gap-2 text-emerald-800 font-medium">
                  <Phone className="w-3.5 h-3.5" />
                  <a href="tel:988" className="hover:underline">Call or Text 988</a>
                </div>
              </div>

              {/* UK */}
              <div className="bg-white/80 border border-amber-200/60 p-2.5 rounded text-xs flex flex-col justify-between">
                <div>
                  <div className="font-semibold text-stone-800 flex items-center gap-1.5">
                    <span>🇬🇧</span> UK — Samaritans
                  </div>
                  <div className="text-stone-600 mt-0.5">24/7 Free confidential listening</div>
                </div>
                <div className="mt-2 flex items-center gap-2 text-emerald-800 font-medium">
                  <Phone className="w-3.5 h-3.5" />
                  <a href="tel:116123" className="hover:underline">116 123</a>
                </div>
              </div>

              {/* Global */}
              <div className="bg-white/80 border border-amber-200/60 p-2.5 rounded text-xs flex flex-col justify-between">
                <div>
                  <div className="font-semibold text-stone-800 flex items-center gap-1.5">
                    <span>🌍</span> International Resources
                  </div>
                  <div className="text-stone-600 mt-0.5">Find help in your country via Befrienders</div>
                </div>
                <div className="mt-2 flex items-center gap-1 text-emerald-800 font-medium">
                  <ExternalLink className="w-3.5 h-3.5" />
                  <a
                    href="https://www.befrienders.org"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
                  >
                    befrienders.org
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
