"use client";

import React, { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import { SafeUser } from "@/lib/auth";
import { COUNTRIES, CountryInfo } from "@/lib/countries";
import { Settings, Trash2, ArrowLeft, Check, AlertCircle, Dices } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<SafeUser | null>(null);
  const [penName, setPenName] = useState("");
  const [selectedCountry, setSelectedCountry] = useState<CountryInfo>(COUNTRIES[0]);

  const [isUpdating, setIsUpdating] = useState(false);
  const [isRolling, setIsRolling] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<string | null>(null);
  const [updateErr, setUpdateErr] = useState<string | null>(null);

  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    fetchSession();
  }, []);

  async function fetchSession() {
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      if (res.ok && data.user) {
        setUser(data.user);
        setPenName(data.user.penName);
        const found = COUNTRIES.find((c) => c.code === data.user.countryCode);
        if (found) setSelectedCountry(found);
      }
    } catch (e) {
      console.error(e);
    }
  }

  // Roll the dice for a new randomized username
  async function handleRollDice() {
    setIsRolling(true);
    setUpdateMsg(null);
    setUpdateErr(null);

    try {
      const res = await fetch("/api/auth/account/random-name", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to roll new username");

      setPenName(data.penName);
      if (user) {
        setUser({ ...user, penName: data.penName });
      }
      setUpdateMsg(`Rolled a new pen name: ${data.penName}!`);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setUpdateErr(err.message);
      } else {
        setUpdateErr("Failed to roll new username");
      }
    } finally {
      setIsRolling(false);
    }
  }

  async function handleUpdateProfile(e: React.FormEvent) {
    e.preventDefault();
    setIsUpdating(true);
    setUpdateMsg(null);
    setUpdateErr(null);

    try {
      const res = await fetch("/api/auth/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          penName: penName.trim(),
          country: selectedCountry.name,
          countryCode: selectedCountry.code,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");

      setUser(data.user);
      setUpdateMsg("Profile updated successfully");
    } catch (err: unknown) {
      if (err instanceof Error) {
        setUpdateErr(err.message);
      } else {
        setUpdateErr("Failed to update profile");
      }
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleDeleteAccount() {
    setIsDeleting(true);
    try {
      const res = await fetch("/api/auth/account", { method: "DELETE" });
      if (res.ok) {
        setUser(null);
        router.push("/");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F6F0]">
      <Navbar
        user={user}
        onOpenAuth={() => {}}
        onLogout={() => {
          fetch("/api/auth/logout", { method: "POST" });
          setUser(null);
          router.push("/");
        }}
      />

      <main className="grow max-w-2xl mx-auto px-4 sm:px-6 py-8 w-full">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-stone-800 transition mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Noticeboard
        </Link>

        <div className="mb-6">
          <h1 className="font-serif text-2xl text-stone-900 font-normal flex items-center gap-2">
            <Settings className="w-5 h-5 text-stone-600" />
            Account & Privacy
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Manage your pen name, country, and privacy controls.
          </p>
        </div>

        {/* Update Public Identity & Dice Reroll */}
        <div className="bg-[#FAF8F5] border border-stone-200/90 rounded-2xl p-6 sm:p-7 sticky-shadow mb-8">
          <h2 className="font-medium text-stone-800 text-sm mb-4">Your Identity</h2>

          {updateMsg && (
            <div className="mb-4 p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs flex items-center gap-2">
              <Check className="w-4 h-4" /> {updateMsg}
            </div>
          )}

          {updateErr && (
            <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4" /> {updateErr}
            </div>
          )}

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-stone-700">
                  Current Username / Pen Name
                </label>
                <button
                  type="button"
                  onClick={handleRollDice}
                  disabled={isRolling}
                  className="flex items-center gap-1.5 text-xs text-rose-700 hover:text-rose-900 font-medium transition cursor-pointer"
                  title="Roll the dice to get a new random username"
                >
                  <span className={`text-base inline-block transition-transform duration-300 ${isRolling ? "rotate-180 scale-125" : "hover:rotate-45"}`}>
                    🎲
                  </span>
                  <span>{isRolling ? "Rolling..." : "Roll New Username"}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={25}
                  value={penName}
                  onChange={(e) => setPenName(e.target.value)}
                  className="w-full text-xs p-2.5 bg-white border border-stone-300 rounded-lg focus:outline-hidden focus:border-stone-500 text-stone-800"
                />
                <button
                  type="button"
                  onClick={handleRollDice}
                  disabled={isRolling}
                  className="p-2.5 bg-white border border-stone-300 hover:bg-stone-50 rounded-lg text-stone-700 transition cursor-pointer"
                  title="Roll dice"
                >
                  <span className="text-base select-none">🎲</span>
                </button>
              </div>
              <p className="text-[10px] text-stone-400 mt-1">
                Click the dice 🎲 at any time to instantly roll a poetic anonymous username.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Country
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

            <button
              type="submit"
              disabled={isUpdating}
              className="px-5 py-2 bg-stone-800 text-stone-100 rounded-lg text-xs font-medium hover:bg-stone-900 transition disabled:opacity-50 cursor-pointer"
            >
              {isUpdating ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>

        {/* Account Deletion & Data Removal */}
        <div className="bg-rose-50/50 border border-rose-200/60 rounded-2xl p-6 sticky-shadow">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-rose-100 text-rose-700 rounded-lg shrink-0">
              <Trash2 className="w-4 h-4" />
            </div>
            <div className="space-y-2">
              <h3 className="font-medium text-rose-950 text-sm">Delete Account & Data</h3>
              <p className="text-xs text-rose-800/80 leading-relaxed">
                Permanently purge your account, gratitude jar, sessions, and private identifiers from the database. This action is irreversible.
              </p>

              {showDeleteConfirm ? (
                <div className="pt-2 flex items-center gap-3">
                  <button
                    onClick={handleDeleteAccount}
                    disabled={isDeleting}
                    className="px-3.5 py-1.5 bg-rose-700 hover:bg-rose-800 text-white rounded-md text-xs font-medium transition cursor-pointer"
                  >
                    {isDeleting ? "Deleting..." : "Yes, Permanently Delete My Account"}
                  </button>
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    className="text-xs text-stone-600 hover:underline cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="mt-1 px-3.5 py-1.5 bg-white border border-rose-300 text-rose-700 hover:bg-rose-50 rounded-md text-xs font-medium transition cursor-pointer"
                >
                  Delete Account
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
