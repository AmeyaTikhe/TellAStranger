"use client";

import React, { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import { SafeUser } from "@/lib/auth";
import { Bell, Heart, ShieldAlert, ArrowLeft, Check } from "lucide-react";
import Link from "next/link";

export default function NotificationsPage() {
  const [user, setUser] = useState<SafeUser | null>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchSession();
  }, []);

  async function fetchSession() {
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      if (data.user) {
        setUser(data.user);
        loadNotifications();
      } else {
        setIsLoading(false);
      }
    } catch {
      setIsLoading(false);
    }
  }

  async function loadNotifications() {
    try {
      const res = await fetch("/api/notifications");
      const data = await res.json();
      if (res.ok) {
        setNotifications(data.notifications || []);
        // Automatically mark as read
        fetch("/api/notifications", { method: "POST" });
      }
    } finally {
      setIsLoading(false);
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
            <Bell className="w-5 h-5 text-stone-600" />
            Notifications
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Quiet updates when your words are appreciated or moderation occurs.
          </p>
        </div>

        {isLoading ? (
          <div className="text-center py-10 text-xs text-stone-400">Loading notifications...</div>
        ) : notifications.length === 0 ? (
          <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl p-8 text-center text-xs text-stone-500 leading-relaxed sticky-shadow">
            No notifications right now. The quiet continues.
          </div>
        ) : (
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`p-4 rounded-xl border text-xs sticky-shadow transition ${
                  n.isRead ? "bg-white/80 border-stone-200/80 text-stone-700" : "bg-amber-50/70 border-amber-200 text-stone-900"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-full shrink-0 mt-0.5 bg-rose-50 text-rose-600">
                    {n.type === "HEART_RECEIVED" ? (
                      <Heart className="w-4 h-4 fill-rose-500" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-amber-600" />
                    )}
                  </div>
                  <div className="space-y-1 grow">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-stone-800">{n.title}</span>
                      <span className="text-[10px] text-stone-400 font-mono">
                        {new Date(n.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-stone-600 leading-relaxed">{n.message}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
