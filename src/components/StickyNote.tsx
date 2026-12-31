"use client";

import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { MessageSquare, Globe, Flag, Sparkles, X } from "lucide-react";
import { getCountryFlag } from "@/lib/countries";
import CommentsSection, { CommentData } from "./CommentsSection";
import ReportModal from "./ReportModal";
import { SafeUser } from "@/lib/auth";
import { getMood } from "@/lib/moods";

export interface StickyNoteProps {
  note: {
    id: string;
    authorId: string;
    authorPenName: string;
    authorCountry: string;
    authorCountryCode: string;
    content: string;
    moodColor: string;
    commentCount: number;
    createdAt?: string | Date;
    isAuthor?: boolean;
    hasUserCommented?: boolean;
    canComment?: boolean;
  };
  user: SafeUser | null;
  onOpenAuth: () => void;
  rotationIndex?: number;
  isStackedBehind?: boolean;
  onExpandChange?: (expanded: boolean) => void;
}

const ROTATION_DEGS = [-0.6, 0.7, -0.4, 0.5, -0.8, 0.3];

interface CardBox {
  left: number;
  top: number;
  width: number;
  height: number;
  rotDeg: number;
}

export default function StickyNote({
  note,
  user,
  onOpenAuth,
  rotationIndex = 0,
  isStackedBehind = false,
  onExpandChange,
}: StickyNoteProps) {
  const articleRef = useRef<HTMLElement>(null);
  const [mounted, setMounted] = useState(false);
  const [isCommentsExpanded, setIsCommentsExpanded] = useState(false);
  const [comments, setComments] = useState<CommentData[]>([]);
  const [hasLoadedComments, setHasLoadedComments] = useState(false);
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [commentCount, setCommentCount] = useState(note.commentCount);
  const [hasUserCommented, setHasUserCommented] = useState(note.hasUserCommented || false);

  // Translation states
  const [isTranslated, setIsTranslated] = useState(false);
  const [translatedText, setTranslatedText] = useState<string | null>(null);
  const [translationSource, setTranslationSource] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);

  // Expanded reader state for reading long notes (pure geometric box animation - NO scale)
  const [isExpanded, setIsExpanded] = useState(false);
  const [isOpenAnim, setIsOpenAnim] = useState(false);
  const [cardBox, setCardBox] = useState<CardBox | null>(null);
  const originBoxRef = useRef<CardBox | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  function getOriginBox(): CardBox | null {
    const el = articleRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const rotDeg = ROTATION_DEGS[rotationIndex % ROTATION_DEGS.length] || 0;
    const origW = el.offsetWidth;
    const origH = el.offsetHeight;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return {
      left: cx - origW / 2,
      top: cy - origH / 2,
      width: origW,
      height: origH,
      rotDeg,
    };
  }

  // Smooth open animation: expands physically in height and position, keeping 1:1 text scale
  function handleOpenExpanded() {
    if (isStackedBehind || isExpanded) return;
    const startBox = getOriginBox();
    if (!startBox) return;

    const targetW = startBox.width;
    const targetH = Math.min(window.innerHeight * 0.85, 520);
    const targetL = (window.innerWidth - targetW) / 2;
    const targetT = (window.innerHeight - targetH) / 2;

    const endBox: CardBox = {
      left: targetL,
      top: targetT,
      width: targetW,
      height: targetH,
      rotDeg: 0,
    };

    originBoxRef.current = startBox;
    setCardBox(startBox);
    setIsExpanded(true);
    onExpandChange?.(true);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setIsOpenAnim(true);
        setCardBox(endBox);
      });
    });
  }

  // Smooth close animation: contracts physically back into the deck note with 1:1 text scale
  function handleCloseExpanded() {
    if (!isExpanded) return;

    const closeBox: CardBox = getOriginBox() ||
      originBoxRef.current || {
        left: 0,
        top: 0,
        width: 512,
        height: 290,
        rotDeg: 0,
      };

    setIsOpenAnim(false);
    setCardBox(closeBox);

    setTimeout(() => {
      setIsExpanded(false);
      onExpandChange?.(false);
    }, 380);
  }

  // Reset interactive states when note changes
  useEffect(() => {
    setCommentCount(note.commentCount);
    setHasUserCommented(note.hasUserCommented || false);
    setIsTranslated(false);
    setTranslatedText(null);
    setIsCommentsExpanded(false);
    setHasLoadedComments(false);
    setComments([]);
  }, [note.id]);

  // Keyboard navigation: Enter to expand current note, Escape to contract back
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target as HTMLElement)?.isContentEditable
      ) {
        return;
      }
      if (e.key === "Enter" && !isStackedBehind && !isExpanded) {
        e.preventDefault();
        handleOpenExpanded();
      } else if (e.key === "Escape" && isExpanded) {
        e.preventDefault();
        handleCloseExpanded();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isStackedBehind, isExpanded, rotationIndex]);

  // Reporting modal
  const [isReportOpen, setIsReportOpen] = useState(false);

  // Organic rotation classes
  const rotations = [
    "rotate-[-0.6deg]",
    "rotate-[0.7deg]",
    "rotate-[-0.4deg]",
    "rotate-[0.5deg]",
    "rotate-[-0.8deg]",
    "rotate-[0.3deg]",
  ];
  const rotationClass = rotations[rotationIndex % rotations.length];

  // Mood configuration: exact hex, text color
  const mood = getMood(note.moodColor);
  const isDarkBg = !isStackedBehind && mood.textColor === "#ffffff";

  // Toggle comments expansion
  async function handleToggleComments() {
    if (isStackedBehind) return;
    if (!isCommentsExpanded && !hasLoadedComments) {
      setIsLoadingComments(true);
      try {
        const res = await fetch(`/api/notes/${note.id}`);
        const data = await res.json();
        if (res.ok && data.comments) {
          setComments(data.comments);
          setHasLoadedComments(true);
          setHasUserCommented(data.note.hasUserCommented);
        }
      } catch (err) {
        console.error("Failed to load comments:", err);
      } finally {
        setIsLoadingComments(false);
      }
    }
    setIsCommentsExpanded(!isCommentsExpanded);
  }

  // Handle translation
  async function handleToggleTranslate() {
    if (isStackedBehind) return;
    if (isTranslated) {
      setIsTranslated(false);
      return;
    }

    if (translatedText) {
      setIsTranslated(true);
      return;
    }

    setIsTranslating(true);
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: note.content, targetLang: "en" }),
      });
      const data = await res.json();
      if (res.ok) {
        setTranslatedText(data.translatedText);
        setTranslationSource(data.sourceLanguage);
        setIsTranslated(true);
      }
    } catch (err) {
      console.error("Translation error:", err);
    } finally {
      setIsTranslating(false);
    }
  }

  // Comment callbacks
  function handleCommentAdded(newComment: CommentData) {
    setComments((prev) => [...prev, newComment]);
    setCommentCount((prev) => prev + 1);
    setHasUserCommented(true);
  }

  function handleCommentHearted(commentId: string) {
    setComments((prev) =>
      prev.map((c) =>
        c.id === commentId ? { ...c, isHeartedByAuthor: true, canHeart: false } : c
      )
    );
  }

  const isAuthor = user ? user.id === note.authorId : false;
  const isLongContent = note.content.length > 140 || note.content.split("\n").length > 3;

  return (
    <>
      <article
        ref={articleRef}
        onClick={() => {
          if (!isStackedBehind) {
            handleOpenExpanded();
          }
        }}
        style={{
          backgroundColor: isStackedBehind ? "#1f43b5" : mood.hex,
          color: isStackedBehind ? "#ffffff" : mood.textColor,
          visibility: isExpanded ? "hidden" : "visible",
        }}
        className={`relative rounded-xl p-5 sm:p-7 sticky-shadow h-[290px] w-full flex flex-col justify-between ${rotationClass} ${
          isStackedBehind
            ? "pointer-events-none opacity-95 select-none"
            : "hover:z-10 cursor-pointer"
        } border-0`}
      >
        {/* Note Header: Author, Country (NO timestamp as requested) */}
        <div
          className={`flex items-center justify-between text-xs mb-2 pb-2 ${
            isDarkBg ? "border-b border-white/15" : "border-b border-black/5"
          }`}
        >
          <div className="flex items-center gap-1.5 font-medium">
            <span className="text-sm" title={note.authorCountry}>
              {getCountryFlag(note.authorCountryCode)}
            </span>
            <span
              style={{ color: isStackedBehind ? "#ffffff" : mood.textColor }}
              className="font-semibold"
            >
              {note.authorPenName}
            </span>
          </div>

          {!isStackedBehind && (
            <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
              {isAuthor && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                    isDarkBg ? "bg-white/20 text-white" : "bg-black/10 text-stone-800"
                  }`}
                >
                  Your note
                </span>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsReportOpen(true);
                }}
                className={`p-1 rounded transition ${
                  isDarkBg ? "text-white/60 hover:text-white" : "text-stone-400 hover:text-stone-700"
                }`}
                title="Report inappropriate content"
                aria-label="Report"
              >
                <Flag className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Note Content / Translated Content (standard fixed height with truncation) */}
        <div
          style={{ color: isStackedBehind ? "#ffffff" : mood.textColor }}
          className="flex-1 my-1 overflow-hidden font-sans text-sm sm:text-[15px] leading-relaxed whitespace-pre-line select-text flex flex-col justify-start"
        >
          {isTranslated && translatedText ? (
            <div className="space-y-1">
              <p className={isLongContent ? "line-clamp-4" : ""}>{translatedText}</p>
              <div
                className={`text-[11px] font-sans italic flex items-center gap-1 pt-1 ${
                  isDarkBg ? "border-t border-white/15 text-white/70" : "border-t border-black/5 text-stone-500"
                }`}
              >
                <Sparkles className="w-3 h-3 text-amber-300" />
                <span>Translated from {translationSource || "original"}</span>
              </div>
            </div>
          ) : (
            <div>
              <p className={isLongContent ? "line-clamp-4" : ""}>{note.content}</p>
              {!isStackedBehind && isLongContent && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenExpanded();
                  }}
                  className="mt-1.5 text-xs font-semibold underline underline-offset-2 opacity-85 hover:opacity-100 transition cursor-pointer inline-flex items-center gap-1"
                >
                  <span>Read more...</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Note Footer: Translate toggle, Comment expansion toggle (icon only, NO counts) */}
        {!isStackedBehind && (
          <div
            onClick={(e) => e.stopPropagation()}
            className={`mt-2 pt-2 flex items-center justify-between text-xs ${
              isDarkBg ? "border-t border-white/15" : "border-t border-black/5"
            }`}
          >
            <button
              onClick={handleToggleTranslate}
              disabled={isTranslating}
              className={`flex items-center gap-1 text-[11px] font-medium underline underline-offset-2 transition ${
                isDarkBg ? "text-white/80 hover:text-white" : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <Globe className="w-3 h-3" />
              {isTranslating ? "Translating..." : isTranslated ? "Show Original" : "Translate"}
            </button>

            {/* Comment Toggle: Icon ONLY as requested */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleOpenExpanded();
                if (!isCommentsExpanded) {
                  handleToggleComments();
                }
              }}
              className={`p-2 rounded-full transition active:scale-95 ${
                isDarkBg
                  ? "bg-white/20 hover:bg-white/30 text-white"
                  : "bg-black/5 hover:bg-black/10 text-stone-700"
              }`}
              title="View responses"
              aria-label="View responses"
            >
              <MessageSquare className="w-4 h-4" />
            </button>
          </div>
        )}
      </article>

      {/* Expanded Note Modal Overlay: Pure geometric container transition (NO text distortion) */}
      {mounted && !isStackedBehind && isExpanded && cardBox && createPortal(
        <div
          style={{
            backgroundColor: isOpenAnim ? mood.expandedOverlay : "transparent",
            transition: "background-color 380ms ease-out, backdrop-filter 380ms ease-out",
          }}
          className={`fixed inset-0 z-50 flex items-center justify-center ${
            isOpenAnim
              ? "backdrop-blur-md"
              : "backdrop-blur-none pointer-events-none"
          }`}
          onClick={handleCloseExpanded}
        >
          {/* Expanded Card: Height & position animate naturally with 1:1 text scale */}
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: mood.hex,
              color: mood.textColor,
              position: "fixed",
              left: `${cardBox.left}px`,
              top: `${cardBox.top}px`,
              width: `${cardBox.width}px`,
              height: `${cardBox.height}px`,
              transform: `rotate(${cardBox.rotDeg}deg)`,
              transformOrigin: "center center",
              borderRadius: isOpenAnim ? "1.5rem" : "0.75rem",
              boxShadow: isOpenAnim
                ? "0 25px 50px -12px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.12)"
                : "2px 4px 12px rgba(0,0,0,0.15)",
              transition:
                "left 380ms cubic-bezier(0.16, 1, 0.3, 1), top 380ms cubic-bezier(0.16, 1, 0.3, 1), height 380ms cubic-bezier(0.16, 1, 0.3, 1), transform 380ms cubic-bezier(0.16, 1, 0.3, 1), border-radius 380ms ease-out, box-shadow 380ms ease-out",
            }}
            className="flex flex-col justify-between overflow-hidden select-text p-5 sm:p-7"
          >
            {/* Expanded Header: exact same typography, spacing & alignment as deck note */}
            <div
              className={`flex items-center justify-between text-xs mb-2 pb-2 shrink-0 ${
                isDarkBg ? "border-b border-white/15" : "border-b border-black/5"
              }`}
            >
              <div className="flex items-center gap-1.5 font-medium">
                <span className="text-sm" title={note.authorCountry}>
                  {getCountryFlag(note.authorCountryCode)}
                </span>
                <span style={{ color: mood.textColor }} className="font-semibold">
                  {note.authorPenName}
                </span>
              </div>

              {/* Action Controls */}
              <div className="flex items-center">
                {isAuthor && (
                  <span
                    className={`mr-2 text-[10px] px-1.5 py-0.5 rounded font-mono ${
                      isDarkBg ? "bg-white/20 text-white" : "bg-black/10 text-stone-800"
                    }`}
                  >
                    Your note
                  </span>
                )}
                <button
                  onClick={() => setIsReportOpen(true)}
                  className={`p-1 rounded transition ${
                    isDarkBg ? "text-white/60 hover:text-white" : "text-stone-400 hover:text-stone-700"
                  }`}
                  title="Report inappropriate content"
                  aria-label="Report"
                >
                  <Flag className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={handleCloseExpanded}
                  style={{
                    opacity: isOpenAnim ? 1 : 0,
                    maxWidth: isOpenAnim ? "28px" : "0px",
                    marginLeft: isOpenAnim ? "6px" : "0px",
                    padding: isOpenAnim ? "0.25rem" : "0px",
                    transition:
                      "opacity 200ms ease-out, max-width 260ms cubic-bezier(0.16, 1, 0.3, 1), margin-left 260ms cubic-bezier(0.16, 1, 0.3, 1), padding 260ms cubic-bezier(0.16, 1, 0.3, 1)",
                  }}
                  className={`rounded-full active:scale-90 overflow-hidden shrink-0 ${
                    !isOpenAnim ? "pointer-events-none" : ""
                  } ${
                    isDarkBg ? "hover:bg-white/20 text-white" : "hover:bg-black/10 text-stone-700"
                  }`}
                  title="Close (Escape or click anywhere outside)"
                  aria-label="Close"
                >
                  <X className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>

            {/* Middle Container: Content + Comments (identical typography to deck note) */}
            <div
              className={`flex-1 my-1 relative select-text ${
                isOpenAnim ? "overflow-y-auto" : "overflow-hidden"
              }`}
            >
              {isTranslated && translatedText ? (
                <div
                  style={{ color: mood.textColor }}
                  className="font-sans text-sm sm:text-[15px] leading-relaxed whitespace-pre-line"
                >
                  <div className="space-y-1.5">
                    <p>{translatedText}</p>
                    <div
                      className={`text-xs font-sans italic flex items-center gap-1 pt-1 ${
                        isDarkBg ? "border-t border-white/15 text-white/70" : "border-t border-black/5 text-stone-500"
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      <span>Machine translated from {translationSource || "original"} • Original preserved</span>
                    </div>
                  </div>
                </div>
              ) : isLongContent ? (
                <div
                  style={{ color: mood.textColor }}
                  className="relative font-sans text-sm sm:text-[15px] leading-relaxed whitespace-pre-line"
                >
                  {/* Full expanded text fades smoothly in/out */}
                  <div
                    style={{
                      opacity: isOpenAnim ? 1 : 0,
                      transition: "opacity 220ms ease-out",
                    }}
                  >
                    <p>{note.content}</p>
                  </div>

                  {/* Deck preview layer (4-line clamp + Read more...) cross-fades cleanly into deck */}
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      opacity: isOpenAnim ? 0 : 1,
                      transition: "opacity 260ms ease-out",
                      pointerEvents: isOpenAnim ? "none" : "auto",
                    }}
                  >
                    <p className="line-clamp-4">{note.content}</p>
                    <div className="mt-1.5 text-xs font-semibold underline underline-offset-2 opacity-85 inline-flex items-center gap-1">
                      <span>Read more...</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  style={{ color: mood.textColor }}
                  className="font-sans text-sm sm:text-[15px] leading-relaxed whitespace-pre-line"
                >
                  <p>{note.content}</p>
                </div>
              )}

              {/* Collapsible Comments Section inside expanded card */}
              {isCommentsExpanded && (
                <div
                  style={{
                    opacity: isOpenAnim ? 1 : 0,
                    transition: "opacity 180ms ease-out",
                  }}
                  className={`mt-3 pt-3 border-t ${isDarkBg ? "border-white/15" : "border-black/10"}`}
                >
                  <CommentsSection
                    noteId={note.id}
                    noteAuthorId={note.authorId}
                    comments={comments}
                    user={user}
                    isAuthor={isAuthor}
                    hasUserCommented={hasUserCommented}
                    canComment={!user?.isGuest && !isAuthor && !hasUserCommented}
                    onCommentAdded={handleCommentAdded}
                    onCommentHearted={handleCommentHearted}
                    onOpenAuth={onOpenAuth}
                  />
                </div>
              )}
            </div>

            {/* Expanded Footer with Translate and Comments */}
            <div
              className={`mt-2 pt-2 flex items-center justify-between text-xs shrink-0 ${
                isDarkBg ? "border-t border-white/15" : "border-t border-black/5"
              }`}
            >
              <button
                onClick={handleToggleTranslate}
                disabled={isTranslating}
                className={`flex items-center gap-1 text-[11px] font-medium underline underline-offset-2 transition ${
                  isDarkBg ? "text-white/80 hover:text-white" : "text-stone-600 hover:text-stone-900"
                }`}
              >
                <Globe className="w-3 h-3" />
                {isTranslating ? "Translating..." : isTranslated ? "Show Original" : "Translate"}
              </button>

              <button
                onClick={handleToggleComments}
                style={{
                  padding: isOpenAnim ? "0.375rem 0.75rem" : "0.5rem",
                  gap: isOpenAnim ? "0.375rem" : "0px",
                  transition:
                    "padding 260ms cubic-bezier(0.16, 1, 0.3, 1), gap 260ms cubic-bezier(0.16, 1, 0.3, 1), background-color 200ms ease",
                }}
                className={`flex items-center rounded-full active:scale-95 ${
                  isDarkBg ? "bg-white/20 hover:bg-white/30 text-white" : "bg-black/5 hover:bg-black/10 text-stone-700"
                }`}
                title="View responses"
              >
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span
                  style={{
                    opacity: isOpenAnim ? 1 : 0,
                    maxWidth: isOpenAnim ? "140px" : "0px",
                    transition: "opacity 180ms ease-out, max-width 260ms cubic-bezier(0.16, 1, 0.3, 1)",
                  }}
                  className="text-xs font-medium overflow-hidden whitespace-nowrap"
                >
                  {isCommentsExpanded ? "Hide responses" : commentCount > 0 ? `${commentCount} responses` : "Respond"}
                </span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Discreet Reporting Modal */}
      {!isStackedBehind && (
        <ReportModal
          isOpen={isReportOpen}
          onClose={() => setIsReportOpen(false)}
          targetType="NOTE"
          targetId={note.id}
        />
      )}
    </>
  );
}
