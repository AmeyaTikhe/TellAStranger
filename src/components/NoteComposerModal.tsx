"use client";

import React, { useState, useEffect } from "react";
import { X, Send, Eye, PenLine, AlertCircle } from "lucide-react";
import { SafeUser } from "@/lib/auth";
import { getCountryFlag } from "@/lib/countries";
import CrisisBanner from "./CrisisBanner";
import { MOOD_LIST, getMood } from "@/lib/moods";

interface NoteComposerModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: SafeUser;
  onNotePublished: (newNote: any) => void;
}

// Crisis words to proactively offer support
const CRISIS_WORDS = [
  "end my life",
  "kill myself",
  "suicide",
  "don't want to live",
  "better off dead",
  "self harm",
  "cutting myself",
];

export default function NoteComposerModal({
  isOpen,
  onClose,
  user,
  onNotePublished,
}: NoteComposerModalProps) {
  const [content, setContent] = useState("");
  const [moodColor, setMoodColor] = useState("happy");
  const [isPreview, setIsPreview] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCrisisHelp, setShowCrisisHelp] = useState(false);

  // Monitor text for crisis keywords gently
  useEffect(() => {
    const lower = content.toLowerCase();
    const hasCrisis = CRISIS_WORDS.some((word) => lower.includes(word));
    setShowCrisisHelp(hasCrisis);
  }, [content]);

  if (!isOpen) return null;

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    if (content.trim().length < 5 || isSubmitting) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: content.trim(),
          moodColor,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to publish note");
      }

      onNotePublished(data.note);
      setContent("");
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to publish note");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const selectedMood = getMood(moodColor);
  const isDarkBg = selectedMood.textColor === "#ffffff";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-xs">
      <div className="bg-[#FAF8F5] border border-stone-200 rounded-2xl max-w-lg w-full p-6 sticky-shadow relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-stone-400 hover:text-stone-700 transition"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-2 mb-4">
          <div className="p-1.5 bg-rose-100/80 rounded-md text-rose-800">
            <PenLine className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-serif text-lg font-medium text-stone-900">
              Leave a Note on the Wall
            </h2>
            <p className="text-xs text-stone-500">
              Writing as <span className="font-medium text-stone-800">{user.penName}</span> {getCountryFlag(user.countryCode)}
            </p>
          </div>
        </div>

        {/* Crisis Reassurance Banner */}
        {showCrisisHelp && (
          <div className="mb-4">
            <CrisisBanner compact />
          </div>
        )}

        {error && (
          <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Mode Switch: Edit vs Live Preview */}
        <div className="flex items-center justify-between mb-3 text-xs">
          <div className="text-stone-500">
            {isPreview ? "Sticky note preview" : "Write your thoughts below"}
          </div>
          <button
            type="button"
            onClick={() => setIsPreview(!isPreview)}
            className="flex items-center gap-1 text-stone-700 hover:text-stone-900 font-medium transition"
          >
            {isPreview ? (
              <>
                <PenLine className="w-3.5 h-3.5" /> Back to Editor
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" /> Preview Sticky Note
              </>
            )}
          </button>
        </div>

        {/* Content Area */}
        {isPreview ? (
          /* Live Sticky Note Preview with exact mood hex and no border */
          <div className="py-2">
            <div
              style={{
                backgroundColor: selectedMood.hex,
                color: selectedMood.textColor,
              }}
              className="rounded-xl p-6 sticky-shadow relative transition-all duration-300 border-0"
            >
              <div
                className={`flex items-center justify-between text-xs mb-3 pb-2 ${
                  isDarkBg ? "border-b border-white/15" : "border-b border-black/5"
                }`}
              >
                <div className="flex items-center gap-1.5 font-medium">
                  <span>{getCountryFlag(user.countryCode)}</span>
                  <span className="font-semibold">{user.penName}</span>
                </div>
                <span className={`text-[10px] italic ${isDarkBg ? "text-white/60" : "text-black/40"}`}>
                  {selectedMood.label}
                </span>
              </div>
              <div className="font-serif text-sm sm:text-base leading-relaxed whitespace-pre-line min-h-[80px]">
                {content.trim() || "(Your note will appear here...)"}
              </div>
            </div>
          </div>
        ) : (
          /* Textarea Composer */
          <div className="space-y-3">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What is sitting quietly in your heart tonight? A memory, an unspoken joy, a heartbreak, or a quiet thought..."
              rows={6}
              maxLength={1500}
              className="w-full text-sm font-serif p-3.5 bg-white border border-stone-300 rounded-xl focus:outline-hidden focus:border-stone-500 text-stone-800 placeholder:font-sans placeholder:text-stone-400 leading-relaxed resize-none"
            />
            <div className="flex items-center justify-between text-xs text-stone-400">
              <span>Minimum 5 characters</span>
              <span className={content.length > 1400 ? "text-amber-700 font-medium" : ""}>
                {content.length}/1500
              </span>
            </div>
          </div>
        )}

        {/* Mood Emojis with Hover Animations */}
        <div className="mt-4 pt-3 border-t border-stone-200">
          <label className="block text-xs font-medium text-stone-700 mb-2">
            Select Mood: <span className="font-semibold text-stone-900">{selectedMood.label}</span>
          </label>

          <div className="flex items-center gap-3">
            {MOOD_LIST.map((m) => {
              const isSelected = moodColor === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMoodColor(m.id)}
                  title={`${m.label} (${m.hex})`}
                  className={`group relative flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-200 cursor-pointer ${
                    isSelected
                      ? "ring-2 ring-stone-800 shadow-md scale-110"
                      : "hover:bg-stone-100 opacity-80 hover:opacity-100"
                  }`}
                  style={{
                    backgroundColor: isSelected ? m.hex : "transparent",
                  }}
                >
                  {/* Apple Emoji with animated bounce/wiggle on hover */}
                  <span className="text-2xl transition-transform duration-200 group-hover:scale-130 group-hover:-translate-y-1 group-hover:rotate-6 active:scale-95 inline-block select-none">
                    {m.emoji}
                  </span>
                  <span
                    className={`text-[10px] font-medium mt-0.5 ${
                      isSelected
                        ? m.textColor === "#ffffff"
                          ? "text-white"
                          : "text-stone-900"
                        : "text-stone-600"
                    }`}
                  >
                    {m.label.split(" ")[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between mt-6 pt-3 border-t border-stone-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-stone-600 hover:text-stone-900 transition"
          >
            Discard
          </button>
          <button
            type="button"
            onClick={handlePublish}
            disabled={content.trim().length < 5 || isSubmitting}
            className="flex items-center gap-1.5 px-5 py-2 bg-stone-800 text-stone-100 rounded-md hover:bg-stone-900 text-xs font-medium transition disabled:opacity-40 sticky-shadow"
          >
            <Send className="w-3.5 h-3.5" />
            {isSubmitting ? "Pinning note..." : "Pin to Wall"}
          </button>
        </div>
      </div>
    </div>
  );
}
