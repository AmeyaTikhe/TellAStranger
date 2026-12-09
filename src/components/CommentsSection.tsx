"use client";

import React, { useState } from "react";
import { Heart, Send, Globe, AlertCircle, Sparkles } from "lucide-react";
import { getCountryFlag } from "@/lib/countries";
import { SafeUser } from "@/lib/auth";

export interface CommentData {
  id: string;
  noteId: string;
  authorId: string;
  authorPenName: string;
  authorCountry: string;
  authorCountryCode: string;
  content: string;
  isHeartedByAuthor: boolean;
  heartedAt: string | null;
  createdAt: string;
  canHeart?: boolean;
}

interface CommentsSectionProps {
  noteId: string;
  noteAuthorId: string;
  comments: CommentData[];
  user: SafeUser | null;
  isAuthor: boolean;
  hasUserCommented: boolean;
  canComment: boolean;
  onCommentAdded: (newComment: CommentData) => void;
  onCommentHearted: (commentId: string) => void;
  onOpenAuth: () => void;
}

export default function CommentsSection({
  noteId,
  noteAuthorId,
  comments,
  user,
  isAuthor,
  hasUserCommented,
  canComment,
  onCommentAdded,
  onCommentHearted,
  onOpenAuth,
}: CommentsSectionProps) {
  const [commentInput, setCommentInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [heartingCommentId, setHeartingCommentId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Translation states per comment
  const [translatedComments, setTranslatedComments] = useState<
    Record<string, { translatedText: string; isShowing: boolean; provider: string; sourceLang: string }>
  >({});
  const [translatingIds, setTranslatingIds] = useState<Record<string, boolean>>({});

  // Handle Translation Toggle for an individual comment
  async function handleToggleTranslate(commentId: string, text: string) {
    if (translatedComments[commentId]?.isShowing) {
      // Toggle back to original
      setTranslatedComments((prev) => ({
        ...prev,
        [commentId]: { ...prev[commentId], isShowing: false },
      }));
      return;
    }

    if (translatedComments[commentId]?.translatedText) {
      // Already fetched, just toggle on
      setTranslatedComments((prev) => ({
        ...prev,
        [commentId]: { ...prev[commentId], isShowing: true },
      }));
      return;
    }

    setTranslatingIds((prev) => ({ ...prev, [commentId]: true }));
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, targetLang: "en" }),
      });
      const data = await res.json();
      if (res.ok) {
        setTranslatedComments((prev) => ({
          ...prev,
          [commentId]: {
            translatedText: data.translatedText,
            provider: data.provider,
            sourceLang: data.sourceLanguage,
            isShowing: true,
          },
        }));
      }
    } catch (err) {
      console.error("Comment translation error:", err);
    } finally {
      setTranslatingIds((prev) => ({ ...prev, [commentId]: false }));
    }
  }

  // Handle Posting the One-Time Comment
  async function handlePostComment(e: React.FormEvent) {
    e.preventDefault();
    if (!commentInput.trim() || isSubmitting) return;

    if (!user) {
      onOpenAuth();
      return;
    }

    if (user.isGuest) {
      setError("Guests cannot leave responses. Please sign in to join the conversation.");
      onOpenAuth();
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/notes/${noteId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: commentInput.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to post comment");
      }

      setCommentInput("");
      onCommentAdded(data.comment);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to share response");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  // Handle Author Heart Appreciation
  async function handleHeartComment(commentId: string) {
    if (heartingCommentId) return;
    setHeartingCommentId(commentId);

    try {
      const res = await fetch(`/api/comments/${commentId}/heart`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Unable to heart comment");
        return;
      }
      onCommentHearted(commentId);
    } catch (err) {
      console.error("Error hearting comment:", err);
    } finally {
      setHeartingCommentId(null);
    }
  }

  // Format relative timestamp
  function formatRelative(dateStr: string) {
    const diff = Math.max(0, Date.now() - new Date(dateStr).getTime());
    const mins = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (mins < 2) return "just now";
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  }

  return (
    <div className="pt-3 border-t border-stone-200/60 mt-3 space-y-3">
      {/* List of Strangers' Comments */}
      {comments.length === 0 ? (
        <div className="py-3 text-center text-xs text-stone-400 italic">
          No responses left yet. Be the first stranger to leave a quiet thought.
        </div>
      ) : (
        <div className="space-y-2.5">
          {comments.map((c) => {
            const translation = translatedComments[c.id];
            const isTranslating = translatingIds[c.id];

            return (
              <div
                key={c.id}
                className="bg-white/70 rounded-md p-3 border border-stone-200/50 text-xs text-stone-800 transition hover:bg-white/95 sticky-shadow"
              >
                {/* Comment Header */}
                <div className="flex items-center justify-between text-[11px] text-stone-500 mb-1">
                  <div className="flex items-center gap-1.5 font-medium text-stone-700">
                    <span title={c.authorCountry}>{getCountryFlag(c.authorCountryCode)}</span>
                    <span>{c.authorPenName}</span>
                    <span className="text-stone-300">•</span>
                    <span className="text-stone-400 font-normal">{formatRelative(c.createdAt)}</span>
                  </div>

                  {/* Heart Action / Heart Badge */}
                  <div className="flex items-center gap-1.5">
                    {c.isHeartedByAuthor ? (
                      <span
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-rose-50 border border-rose-200/80 text-rose-700 text-[10px] font-medium"
                        title="The author appreciated this response"
                      >
                        <Heart className="w-3 h-3 fill-rose-500 text-rose-500 animate-pulse" />
                        Hearted by Author
                      </span>
                    ) : isAuthor ? (
                      <button
                        onClick={() => handleHeartComment(c.id)}
                        disabled={heartingCommentId === c.id}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-medium transition active:scale-95 disabled:opacity-50"
                        title="Leave a heart in their gratitude jar (one-time appreciation)"
                      >
                        <Heart className="w-3 h-3 text-rose-600" />
                        {heartingCommentId === c.id ? "Hearting..." : "Heart Response"}
                      </button>
                    ) : null}
                  </div>
                </div>

                {/* Comment Text / Translated Text */}
                <div className="leading-relaxed text-stone-800 font-normal pl-0.5">
                  {translation?.isShowing ? (
                    <div className="space-y-1">
                      <p className="text-stone-900">{translation.translatedText}</p>
                      <div className="text-[10px] text-stone-400 italic flex items-center gap-1">
                        <span>Machine-translated from {translation.sourceLang}</span>
                      </div>
                    </div>
                  ) : (
                    <p>{c.content}</p>
                  )}
                </div>

                {/* Translation button */}
                <div className="mt-1.5 flex items-center gap-2 text-[10px] text-stone-400">
                  <button
                    onClick={() => handleToggleTranslate(c.id, c.content)}
                    disabled={isTranslating}
                    className="hover:text-stone-700 transition flex items-center gap-1 underline underline-offset-2"
                  >
                    <Globe className="w-2.5 h-2.5" />
                    {isTranslating
                      ? "Translating..."
                      : translation?.isShowing
                      ? "Show Original"
                      : "Translate"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ONE-TIME INTERACTION COMPOSER / GUARDS */}
      <div className="pt-2">
        {error && (
          <div className="p-2 mb-2 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded flex items-start gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {isAuthor ? (
          <div className="p-2.5 bg-amber-50/70 border border-amber-200/50 rounded text-xs text-stone-600 leading-relaxed text-center">
            As the note author, you cannot comment on your own note. You can leave hearts on thoughtful responses above to fill strangers&apos; gratitude jars.
          </div>
        ) : hasUserCommented ? (
          <div className="p-2.5 bg-stone-100/90 border border-stone-200/70 rounded text-xs text-stone-600 leading-relaxed text-center flex items-center justify-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-700" />
            <span>You have shared your one quiet response to this note. Thank you for your warmth.</span>
          </div>
        ) : user?.isGuest ? (
          <div className="p-2.5 bg-stone-100/80 border border-stone-200/60 rounded text-xs text-stone-600 flex items-center justify-between">
            <span>Guests cannot leave responses. Create an account to reach out.</span>
            <button
              onClick={onOpenAuth}
              className="px-2.5 py-1 bg-stone-800 text-stone-100 rounded text-[11px] font-medium hover:bg-stone-900 transition"
            >
              Sign In
            </button>
          </div>
        ) : !user ? (
          <div className="p-2.5 bg-stone-100/80 border border-stone-200/60 rounded text-xs text-stone-600 flex items-center justify-between">
            <span>Sign in to leave a one-time response for this stranger.</span>
            <button
              onClick={onOpenAuth}
              className="px-2.5 py-1 bg-stone-800 text-stone-100 rounded text-[11px] font-medium hover:bg-stone-900 transition"
            >
              Sign In
            </button>
          </div>
        ) : (
          <form onSubmit={handlePostComment} className="space-y-1.5">
            <div className="relative">
              <textarea
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="Leave a thoughtful response... (You can only reply once to this note)"
                rows={2}
                maxLength={600}
                className="w-full text-xs p-2.5 bg-white border border-stone-300 rounded-md focus:outline-hidden focus:border-stone-500 text-stone-800 placeholder:text-stone-400"
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-stone-400">
              <span className="italic">One-time interaction rule applies.</span>
              <div className="flex items-center gap-2">
                <span>{commentInput.length}/600</span>
                <button
                  type="submit"
                  disabled={!commentInput.trim() || isSubmitting}
                  className="px-3 py-1.5 bg-stone-800 text-stone-100 rounded-md hover:bg-stone-900 text-xs font-medium transition flex items-center gap-1 disabled:opacity-40"
                >
                  <Send className="w-3 h-3" />
                  {isSubmitting ? "Sending..." : "Send Response"}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
