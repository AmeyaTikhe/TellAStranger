"use client";

import React, { useState } from "react";
import { X, AlertTriangle, ShieldCheck, CheckCircle2 } from "lucide-react";

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetType: "NOTE" | "COMMENT";
  targetId: string;
}

const CATEGORIES = [
  { id: "HARASSMENT", label: "Harassment or Bullying", desc: "Targeted cruelty, humiliation, or persistent intimidation" },
  { id: "HATE_SPEECH", label: "Hate Speech", desc: "Attacks or slurs based on identity, race, religion, or orientation" },
  { id: "THREATS", label: "Threats or Violence", desc: "Direct threats of physical harm or violence" },
  { id: "EXPLICIT_ABUSE", label: "Explicitly Abusive Content", desc: "Obscene harassment, sexual abuse, or non-consensual imagery" },
  { id: "SPAM", label: "Spam or Advertising", desc: "Commercial promotion, bots, or repetitive link dumping" },
  { id: "MISINFORMATION", label: "Dangerous Misinformation", desc: "Harmful health hoaxes or dangerous fraud" },
  { id: "OTHER", label: "Other Harmful Material", desc: "Any other content posing genuine danger" },
];

export default function ReportModal({
  isOpen,
  onClose,
  targetType,
  targetId,
}: ReportModalProps) {
  const [category, setCategory] = useState("HARASSMENT");
  const [details, setDetails] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType,
          targetId,
          category,
          details,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit report");
      }

      setIsSuccess(true);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An error occurred");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-xs">
      <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl max-w-md w-full p-6 sticky-shadow relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-stone-400 hover:text-stone-700 transition"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {isSuccess ? (
          <div className="text-center py-6 space-y-4">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-800 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3 className="font-medium text-stone-900 text-lg">Report Received</h3>
            <p className="text-stone-600 text-sm leading-relaxed max-w-sm mx-auto">
              Thank you for caring for this quiet sanctuary. Our community team reviews reports with human judgment to maintain safety while protecting sincere emotional vulnerability.
            </p>
            <button
              onClick={onClose}
              className="mt-4 px-5 py-2 bg-stone-800 text-stone-100 rounded-md hover:bg-stone-900 text-sm font-medium transition"
            >
              Return to Wall
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-amber-100 text-amber-800 rounded-md">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-stone-900 text-base">Report Content</h3>
                <p className="text-stone-500 text-xs">Help us keep this space respectful and safe</p>
              </div>
            </div>

            {/* Philosophy Reminder */}
            <div className="bg-stone-100/80 border border-stone-200/80 rounded-lg p-3 text-xs text-stone-600 leading-relaxed flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-stone-500 shrink-0 mt-0.5" />
              <span>
                <strong>A gentle reminder:</strong> Please do not report someone simply for sharing sadness, grief, heartbreak, or loneliness. Violets&amp;Blues is built for raw, honest human expression.
              </span>
            </div>

            {error && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded text-xs">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-xs font-medium text-stone-700">Reason for report</label>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {CATEGORIES.map((cat) => (
                  <label
                    key={cat.id}
                    className={`flex items-start gap-2.5 p-2 rounded-lg border text-xs cursor-pointer transition ${
                      category === cat.id
                        ? "bg-amber-50/80 border-amber-300 text-stone-900"
                        : "bg-white border-stone-200 text-stone-600 hover:bg-stone-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="category"
                      value={cat.id}
                      checked={category === cat.id}
                      onChange={() => setCategory(cat.id)}
                      className="mt-0.5 text-stone-800 focus:ring-0"
                    />
                    <div>
                      <div className="font-medium text-stone-800">{cat.label}</div>
                      <div className="text-[11px] text-stone-500">{cat.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-stone-700">Additional context (optional)</label>
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Briefly clarify why this content poses harm..."
                rows={2}
                maxLength={400}
                className="w-full text-xs p-2.5 bg-white border border-stone-300 rounded-md focus:outline-hidden focus:border-stone-500 text-stone-800 placeholder:text-stone-400"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-200">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 text-xs text-stone-600 hover:text-stone-900 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 bg-stone-800 text-stone-100 rounded-md hover:bg-stone-900 text-xs font-medium transition disabled:opacity-50"
              >
                {isSubmitting ? "Submitting..." : "Submit Report"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
