"use client";

import React, { useState } from "react";
import { X, Sparkles, Compass, UserCheck, KeyRound, Dices } from "lucide-react";
import { COUNTRIES, CountryInfo } from "@/lib/countries";
import { SafeUser } from "@/lib/auth";
import { generateRandomPenName } from "@/lib/randomUsername";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: SafeUser) => void;
  initialMode?: "choose" | "google" | "paper_hearts" | "guest";
}

export default function AuthModal({
  isOpen,
  onClose,
  onSuccess,
  initialMode = "choose",
}: AuthModalProps) {
  const [mode, setMode] = useState<"choose" | "google" | "paper_hearts" | "guest">(
    initialMode
  );
  const [paperTab, setPaperTab] = useState<"login" | "signup">("signup");

  // Form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [penName, setPenName] = useState("GentleStranger");
  const [selectedCountry, setSelectedCountry] = useState<CountryInfo>(COUNTRIES[0]);

  // Google email simulation
  const [googleEmail, setGoogleEmail] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    setPenName(generateRandomPenName());
  }, []);

  if (!isOpen) return null;

  function handleRerollName() {
    setPenName(generateRandomPenName());
  }

  // Handle Continuing as Guest
  async function handleContinueGuest() {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/guest", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to continue as guest");
      onSuccess(data.user);
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An error occurred");
      }
    } finally {
      setIsLoading(false);
    }
  }

  // Handle Violets and Blues Account (Email + Password)
  async function handlePaperHeartsSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/paper-hearts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: paperTab,
          email,
          password,
          penName: paperTab === "signup" ? penName.trim() : undefined,
          country: selectedCountry.name,
          countryCode: selectedCountry.code,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Authentication failed");

      onSuccess(data.user);
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Authentication failed");
      }
    } finally {
      setIsLoading(false);
    }
  }

  // Handle Google Sign in / Sign up
  async function handleGoogleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const emailToUse = googleEmail.trim() || `stranger_${Date.now()}@gmail.com`;
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailToUse,
          penName: penName.trim() || generateRandomPenName(),
          country: selectedCountry.name,
          countryCode: selectedCountry.code,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to sign in with Google");
      onSuccess(data.user);
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An error occurred");
      }
    } finally {
      setIsLoading(false);
    }
  }

  // Handle Quick Demo Account Switch
  async function handleDemoLogin(demoUserId: string) {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoUserId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to log in with demo account");
      onSuccess(data.user);
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An error occurred");
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-xs">
      <div className="bg-[#FAF8F5] border border-stone-200 rounded-2xl max-w-md w-full p-6 sm:p-7 sticky-shadow relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-stone-400 hover:text-stone-700 transition cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-rose-100/70 text-rose-800 mb-2">
            <Sparkles className="w-5 h-5" />
          </div>
          <h2 className="text-xl font-serif font-medium text-stone-900">
            Violets and Blues
          </h2>
          <p className="text-xs text-stone-500 mt-1">
            A quiet space where your real identity stays completely private.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs leading-relaxed">
            {error}
          </div>
        )}

        {/* 1. CHOOSE SIGN-IN OPTION */}
        {mode === "choose" && (
          <div className="space-y-3">
            {/* Continue with Violets and Blues Account */}
            <button
              onClick={() => setMode("paper_hearts")}
              className="w-full flex items-center justify-center gap-3 py-2.5 px-4 bg-stone-900 hover:bg-black text-white rounded-xl text-xs font-medium transition sticky-shadow cursor-pointer"
            >
              <KeyRound className="w-4 h-4 text-rose-300" />
              Continue with Violets and Blues Account
            </button>

            {/* Google OAuth (Industry standard) */}
            <button
              onClick={() => setMode("google")}
              className="w-full flex items-center justify-center gap-3 py-2.5 px-4 bg-white hover:bg-stone-50 border border-stone-300 rounded-xl text-xs font-medium text-stone-800 transition sticky-shadow cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              Continue with Google
            </button>

            {/* Guest */}
            <div className="pt-2">
              <button
                onClick={handleContinueGuest}
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-stone-100 hover:bg-stone-200/80 border border-stone-200 rounded-xl text-xs font-medium text-stone-700 transition cursor-pointer"
              >
                <Compass className="w-4 h-4 text-stone-500" />
                {isLoading ? "Entering..." : "Browse as a Guest"}
              </button>
              <p className="text-[11px] text-stone-400 text-center mt-1.5">
                Guests can read notes and translations, but cannot post or comment.
              </p>
            </div>

            {/* Instant Demo Accounts */}
            <div className="pt-4 border-t border-stone-200 mt-4">
              <div className="text-[11px] font-medium text-stone-500 mb-2 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-amber-700" />
                Instant Demo Logins:
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => handleDemoLogin("user-chai")}
                  className="p-2 bg-amber-50/70 border border-amber-200/60 rounded-lg text-left hover:bg-amber-100/60 transition cursor-pointer"
                >
                  <div className="font-medium text-stone-800 flex items-center gap-1">
                    <span>🇮🇳</span> MonsoonChai
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleDemoLogin("user-aurora")}
                  className="p-2 bg-sky-50/70 border border-sky-200/60 rounded-lg text-left hover:bg-sky-100/60 transition cursor-pointer"
                >
                  <div className="font-medium text-stone-800 flex items-center gap-1">
                    <span>🇳🇴</span> WinterAurora
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2. VIOLETS AND BLUES ACCOUNT (EMAIL + PASSWORD) */}
        {mode === "paper_hearts" && (
          <div className="space-y-4">
            {/* Tabs: Sign Up vs Log In */}
            <div className="flex rounded-xl bg-stone-200/60 p-1 text-xs">
              <button
                type="button"
                onClick={() => setPaperTab("signup")}
                className={`flex-1 py-1.5 text-center font-medium rounded-lg transition ${
                  paperTab === "signup" ? "bg-white text-stone-900 shadow-2xs" : "text-stone-600 hover:text-stone-900"
                }`}
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => setPaperTab("login")}
                className={`flex-1 py-1.5 text-center font-medium rounded-lg transition ${
                  paperTab === "login" ? "bg-white text-stone-900 shadow-2xs" : "text-stone-600 hover:text-stone-900"
                }`}
              >
                Log In
              </button>
            </div>

            <form onSubmit={handlePaperHeartsSubmit} className="space-y-3.5">
              {paperTab === "signup" && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-stone-700">
                      Assigned Pen Name (Anonymous)
                    </label>
                    <button
                      type="button"
                      onClick={handleRerollName}
                      className="flex items-center gap-1 text-[11px] text-rose-700 hover:text-rose-900 font-medium transition cursor-pointer"
                      title="Roll dice to reroll"
                    >
                      <span className="text-sm">🎲</span> Reroll Name
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      required
                      value={penName}
                      onChange={(e) => setPenName(e.target.value)}
                      className="w-full text-xs p-2.5 bg-white border border-stone-300 rounded-lg text-stone-800 font-medium"
                    />
                    <button
                      type="button"
                      onClick={handleRerollName}
                      className="p-2.5 bg-white border border-stone-300 hover:bg-stone-50 rounded-lg text-stone-700 cursor-pointer"
                      title="Reroll name"
                    >
                      🎲
                    </button>
                  </div>
                  <p className="text-[10px] text-stone-400 mt-1">
                    Randomly generated. Click 🎲 anytime to reroll.
                  </p>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full text-xs p-2.5 bg-white border border-stone-300 rounded-lg focus:outline-hidden focus:border-stone-500 text-stone-800"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full text-xs p-2.5 bg-white border border-stone-300 rounded-lg focus:outline-hidden focus:border-stone-500 text-stone-800"
                />
              </div>

              {paperTab === "signup" && (
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Your Country
                  </label>
                  <select
                    value={selectedCountry.code}
                    onChange={(e) => {
                      const found = COUNTRIES.find((c) => c.code === e.target.value);
                      if (found) setSelectedCountry(found);
                    }}
                    className="w-full text-xs p-2.5 bg-white border border-stone-300 rounded-lg focus:outline-hidden focus:border-stone-500 text-stone-800"
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setMode("choose")}
                  className="text-xs text-stone-500 hover:text-stone-800 transition cursor-pointer"
                >
                  ← Other Options
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-5 py-2.5 bg-stone-900 text-stone-100 rounded-lg hover:bg-black text-xs font-medium transition disabled:opacity-50 cursor-pointer"
                >
                  {isLoading
                    ? "Processing..."
                    : paperTab === "signup"
                    ? "Create Account"
                    : "Log In"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* 3. GOOGLE ACCESS FORM */}
        {mode === "google" && (
          <form onSubmit={handleGoogleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Google Account Email
              </label>
              <input
                type="email"
                required
                value={googleEmail}
                onChange={(e) => setGoogleEmail(e.target.value)}
                placeholder="your.email@gmail.com"
                className="w-full text-xs p-2.5 bg-white border border-stone-300 rounded-lg focus:outline-hidden focus:border-stone-500 text-stone-800"
              />
              <p className="text-[10px] text-stone-400 mt-1">
                Your email is hashed for authentication and never displayed publicly.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-stone-700">
                  Assigned Anonymous Pen Name
                </label>
                <button
                  type="button"
                  onClick={handleRerollName}
                  className="flex items-center gap-1 text-[11px] text-rose-700 hover:text-rose-900 font-medium transition cursor-pointer"
                  title="Reroll name"
                >
                  <span className="text-sm">🎲</span> Reroll Name
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  value={penName}
                  onChange={(e) => setPenName(e.target.value)}
                  className="w-full text-xs p-2.5 bg-white border border-stone-300 rounded-lg text-stone-800 font-medium"
                />
                <button
                  type="button"
                  onClick={handleRerollName}
                  className="p-2.5 bg-white border border-stone-300 hover:bg-stone-50 rounded-lg text-stone-700 cursor-pointer"
                  title="Reroll name"
                >
                  🎲
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Your Country
              </label>
              <select
                value={selectedCountry.code}
                onChange={(e) => {
                  const found = COUNTRIES.find((c) => c.code === e.target.value);
                  if (found) setSelectedCountry(found);
                }}
                className="w-full text-xs p-2.5 bg-white border border-stone-300 rounded-lg focus:outline-hidden focus:border-stone-500 text-stone-800"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setMode("choose")}
                className="text-xs text-stone-500 hover:text-stone-800 transition cursor-pointer"
              >
                ← Back
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-5 py-2.5 bg-stone-900 text-stone-100 rounded-lg hover:bg-black text-xs font-medium transition disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? "Signing in..." : "Continue with Google"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
