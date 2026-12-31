"use client";

import React, { useEffect, useState, useRef } from "react";
import Navbar from "@/components/Navbar";
import StickyNote from "@/components/StickyNote";
import NoteComposerModal from "@/components/NoteComposerModal";
import AuthModal from "@/components/AuthModal";
import CalmWaveParticles from "@/components/CalmWaveParticles";
import { getMood } from "@/lib/moods";
import { SafeUser } from "@/lib/auth";
import { PenLine, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

export default function HomePage() {
  const [user, setUser] = useState<SafeUser | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notes, setNotes] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Animation states for tactile stack shuffling
  const [animationState, setAnimationState] = useState<"next" | "prev" | null>(null);
  const isAnimatingRef = useRef(false);

  // Expanded reader state for immersive reading & background transition
  const [isNoteExpanded, setIsNoteExpanded] = useState(false);

  // Modals
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isComposerOpen, setIsComposerOpen] = useState(false);

  useEffect(() => {
    fetchSession();
    fetchNotes();
  }, []);

  // Keyboard navigation (Left / Right arrow keys)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || isNoteExpanded) {
        return;
      }
      if (e.key === "ArrowLeft") {
        handlePrev();
      } else if (e.key === "ArrowRight") {
        handleNext();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [notes.length, currentIndex, isNoteExpanded]);

  async function fetchSession() {
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      if (res.ok && data.user) {
        setUser(data.user);
        fetchNotifications();
      }
    } catch (e) {
      console.error("Session check error:", e);
    }
  }

  async function fetchNotifications() {
    try {
      const res = await fetch("/api/notifications");
      const data = await res.json();
      if (res.ok) {
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (e) {
      console.error("Notifications fetch error:", e);
    }
  }

  async function fetchNotes() {
    setIsLoading(true);
    try {
      const res = await fetch("/api/notes");
      const data = await res.json();
      if (res.ok && data.notes) {
        setNotes(data.notes);
        setCurrentIndex(0);
      }
    } catch (e) {
      console.error("Fetch notes error:", e);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
      setUnreadCount(0);
    } catch (e) {
      console.error("Logout error:", e);
    }
  }

  function handleOpenComposer() {
    if (!user || user.isGuest) {
      setIsAuthOpen(true);
      return;
    }
    setIsComposerOpen(true);
  }

  function handleNotePublished(newNote: any) {
    setNotes((prev) => [newNote, ...prev]);
    setCurrentIndex(0);
  }

  // Shuffle Next: pick active note up and place it behind the stack
  function handleNext() {
    if (isNoteExpanded || notes.length <= 1 || isAnimatingRef.current) return;
    isAnimatingRef.current = true;
    setAnimationState("next");

    setTimeout(() => {
      setCurrentIndex((prev) => (prev < notes.length - 1 ? prev + 1 : 0));
      setAnimationState(null);
      isAnimatingRef.current = false;
    }, 550);
  }

  // Shuffle Previous: raise note from the back of the stack and place it in front
  function handlePrev() {
    if (isNoteExpanded || notes.length <= 1 || isAnimatingRef.current) return;
    isAnimatingRef.current = true;
    setAnimationState("prev");

    setTimeout(() => {
      setCurrentIndex((prev) => (prev > 0 ? prev - 1 : notes.length - 1));
      setAnimationState(null);
      isAnimatingRef.current = false;
    }, 550);
  }

  const currentNote = notes[currentIndex];
  const currentMood = currentNote ? getMood(currentNote.moodColor) : null;
  const nextNote1 = notes.length > 0 ? notes[(currentIndex + 1) % notes.length] : null;
  const nextNote2 = notes.length > 0 ? notes[(currentIndex + 2) % notes.length] : null;
  const prevNote = notes.length > 0 ? notes[(currentIndex - 1 + notes.length) % notes.length] : null;

  return (
    <div
      style={{
        backgroundColor: isNoteExpanded && currentMood ? currentMood.expandedBg : "#529cff",
      }}
      className="relative min-h-screen flex flex-col transition-colors duration-700 ease-in-out overflow-x-hidden"
    >
      {/* Calm ocean-inspired particle gradient wave animation at the bottom */}
      <CalmWaveParticles dimmed={isNoteExpanded} />

      {/* Navigation (merged seamlessly with blue background) */}
      <Navbar
        user={user}
        unreadCount={unreadCount}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
      />

      {/* Main Single Note Stack Stage */}
      <main className="relative z-10 grow flex flex-col items-center justify-center px-4 sm:px-6 py-8 w-full max-w-2xl mx-auto">
        {isLoading ? (
          <div className="py-20 text-center space-y-3">
            <RefreshCw className="w-6 h-6 animate-spin text-white/70 mx-auto" />
            <p className="text-xs text-white/85">Listening for a note from a stranger...</p>
          </div>
        ) : notes.length === 0 ? (
          <div className="text-center bg-white/85 backdrop-blur-sm rounded-xl border border-white/40 p-8 max-w-md mx-auto space-y-3">
            <p className="font-sans font-semibold text-stone-800 text-base">The board is quiet.</p>
            <p className="text-xs text-stone-500 leading-relaxed">
              No notes found. Be the first to leave a thought.
            </p>
            <button
              onClick={handleOpenComposer}
              className="mt-2 px-4 py-2 bg-stone-800 text-stone-100 rounded-md text-xs font-medium hover:bg-stone-900 transition cursor-pointer"
            >
              Write the First Note
            </button>
          </div>
        ) : (
          <div className="w-full flex flex-col items-center space-y-8">
            {/* The Physical Sticky Note Stack */}
            <div className="relative w-full max-w-lg h-[290px] overflow-visible">
              {/* Stack Layer 2 (Deepest back layer - anchor of the deck) */}
              {nextNote2 && (
                <div
                  className="absolute inset-x-0 top-0 h-[290px] pointer-events-none select-none"
                  style={{
                    zIndex: 5,
                    transform: "translateY(-16px) scale(0.92) rotate(2deg)",
                  }}
                  aria-hidden="true"
                >
                  <StickyNote
                    note={nextNote2}
                    user={null}
                    onOpenAuth={() => {}}
                    isStackedBehind={true}
                    rotationIndex={currentIndex + 2}
                  />
                </div>
              )}

              {/* Stack Layer 1 (Middle layer behind front card - always #1f43b5) */}
              {nextNote1 && (
                <div
                  className="absolute inset-x-0 top-0 h-[290px] pointer-events-none select-none"
                  style={{
                    zIndex: 10,
                    transform: "translateY(-8px) scale(0.96) rotate(-1.5deg)",
                  }}
                  aria-hidden="true"
                >
                  <StickyNote
                    note={nextNote1}
                    user={null}
                    onOpenAuth={() => {}}
                    isStackedBehind={true}
                    rotationIndex={currentIndex + 1}
                  />
                </div>
              )}

              {/* When animating NEXT: reveal next note underneath in full mood color */}
              {animationState === "next" && nextNote1 && (
                <div
                  className="absolute inset-x-0 top-0 h-[290px] pointer-events-none"
                  style={{ zIndex: 15 }}
                >
                  <StickyNote
                    key={`reveal-next-${nextNote1.id}`}
                    note={nextNote1}
                    user={user}
                    onOpenAuth={() => {}}
                    rotationIndex={currentIndex + 1}
                    isStackedBehind={false}
                  />
                </div>
              )}

              {/* If animating PREV: note raises from the back and lands on the front */}
              {animationState === "prev" && prevNote && (
                <div className="absolute inset-x-0 top-0 h-[290px] pointer-events-none anim-pull-from-behind">
                  <StickyNote
                    key={`anim-prev-${prevNote.id}`}
                    note={prevNote}
                    user={user}
                    onOpenAuth={() => {}}
                    rotationIndex={currentIndex - 1}
                    isStackedBehind={false}
                  />
                </div>
              )}

              {/* Active Foreground Note */}
              <div
                className={`relative w-full h-[290px] ${
                  animationState === "next"
                    ? "anim-pick-and-place-behind pointer-events-none"
                    : animationState === "prev"
                    ? "anim-step-backward pointer-events-none"
                    : ""
                }`}
                style={{ zIndex: animationState === "next" ? undefined : 20 }}
              >
                <StickyNote
                  key={currentNote.id}
                  note={currentNote}
                  user={user}
                  onOpenAuth={() => setIsAuthOpen(true)}
                  rotationIndex={currentIndex}
                  isStackedBehind={false}
                  onExpandChange={setIsNoteExpanded}
                />
              </div>
            </div>

            {/* Previous and Next Navigation Buttons (hidden without altering layout height) */}
            <div
              className={`flex items-center justify-center gap-5 pt-3 select-none z-20 transition-opacity duration-300 ${
                isNoteExpanded ? "opacity-0 pointer-events-none invisible" : "opacity-100"
              }`}
            >
              <button
                onClick={handlePrev}
                disabled={animationState !== null || isNoteExpanded}
                className="flex items-center justify-center w-12 h-12 rounded-full bg-white/95 hover:bg-white text-stone-700 hover:text-stone-900 border border-stone-200/90 sticky-shadow transition active:scale-95 group cursor-pointer disabled:opacity-60"
                title="Previous note (or Left Arrow)"
                aria-label="Previous note"
              >
                <ChevronLeft className="w-5 h-5 text-stone-600 group-hover:text-stone-900 group-hover:-translate-x-0.5 transition-transform" />
              </button>

              <button
                onClick={handleNext}
                disabled={animationState !== null || isNoteExpanded}
                className="flex items-center justify-center w-12 h-12 rounded-full bg-white/95 hover:bg-white text-stone-700 hover:text-stone-900 border border-stone-200/90 sticky-shadow transition active:scale-95 group cursor-pointer disabled:opacity-60"
                title="Next note (or Right Arrow)"
                aria-label="Next note"
              >
                <ChevronRight className="w-5 h-5 text-stone-600 group-hover:text-stone-900 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Floating Action Button: "Write a Note" */}
      <aside
        aria-label="Quick Actions"
        className={`fixed bottom-6 right-6 z-30 transition-opacity duration-300 ${
          isNoteExpanded ? "opacity-0 pointer-events-none invisible" : "opacity-100"
        }`}
      >
        <button
          onClick={handleOpenComposer}
          disabled={isNoteExpanded}
          className="flex items-center gap-2 px-4 py-3 bg-stone-800 hover:bg-stone-900 text-stone-100 rounded-full sticky-shadow transition-all duration-200 active:scale-95 group cursor-pointer"
          title="Write a sticky note to strangers"
        >
          <PenLine className="w-4 h-4 text-amber-300 group-hover:rotate-12 transition-transform" />
          <span className="text-xs font-medium tracking-wide">Write a Note</span>
        </button>
      </aside>

      {/* Minimal Footer */}
      <footer className="relative z-10 py-6 text-center text-xs space-y-1">
        <div
          className={`flex items-center justify-center gap-4 text-xs font-medium transition-colors duration-500 ${
            isNoteExpanded
              ? "text-white/80"
              : "text-[#1f43b5]/85"
          }`}
        >
          <Link href="/about" className={isNoteExpanded ? "hover:text-white transition" : "hover:text-[#1f43b5] transition"}>About</Link>
          <span>•</span>
          <Link href="/resources" className={isNoteExpanded ? "hover:text-white transition" : "hover:text-[#1f43b5] transition"}>Get Help</Link>
          <span>•</span>
          <Link href="/settings" className={isNoteExpanded ? "hover:text-white transition" : "hover:text-[#1f43b5] transition"}>Account & Privacy</Link>
        </div>
      </footer>

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={(newUser) => {
          setUser(newUser);
          fetchNotes();
          fetchNotifications();
        }}
      />

      {/* Note Composer Modal */}
      {user && !user.isGuest && (
        <NoteComposerModal
          isOpen={isComposerOpen}
          onClose={() => setIsComposerOpen(false)}
          user={user}
          onNotePublished={handleNotePublished}
        />
      )}
    </div>
  );
}
