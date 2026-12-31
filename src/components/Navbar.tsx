"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Feather,
  Heart,
  Shield,
  LifeBuoy,
  Info,
  Bell,
  Menu,
  X,
  LogOut,
  Settings,
  User as UserIcon,
  Sparkles,
} from "lucide-react";
import { SafeUser } from "@/lib/auth";
import { getCountryFlag } from "@/lib/countries";

interface NavbarProps {
  user: SafeUser | null;
  unreadCount?: number;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export default function Navbar({
  user,
  unreadCount = 0,
  onOpenAuth,
  onLogout,
}: NavbarProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const navLinks = [
    { href: "/", label: "The Wall" },
    { href: "/gratitude", label: "Gratitude Jar", icon: Heart, count: user?.gratitudeCount },
    { href: "/resources", label: "Crisis Resources", icon: LifeBuoy },
    { href: "/about", label: "About", icon: Info },
  ];

  const isMergedBlue = pathname === "/";
  const isMergedDark =
    pathname === "/gratitude" || pathname === "/resources" || pathname === "/about";
  const isMerged = isMergedBlue || isMergedDark;
  const isDarkPage = false;
  const isDark = isMergedDark || isDarkPage;

  return (
    <header
      className={`z-40 transition-all ${
        isMerged
          ? "relative bg-transparent"
          : isDarkPage
          ? "sticky top-0 bg-zinc-950/88 backdrop-blur-md border-b border-zinc-800/80"
          : "sticky top-0 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-stone-200/80"
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Brand Logo & Wordmark */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition ${
              isMerged
                ? "bg-white/15 border border-white/25 text-white group-hover:bg-white/25"
                : isDarkPage
                ? "bg-zinc-900 border border-zinc-800 text-zinc-200 group-hover:bg-zinc-800"
                : "bg-rose-100/80 border border-rose-200/60 text-rose-900 group-hover:bg-rose-200/80"
            }`}
          >
            <Heart
              className={`w-4 h-4 ${
                isMerged
                  ? "text-white fill-white/30"
                  : isDarkPage
                  ? "text-zinc-200 fill-zinc-400/35"
                  : "text-rose-700 fill-rose-500/40"
              }`}
            />
          </div>
          <div className="flex flex-col">
            <span
              className={`font-sans text-lg font-semibold tracking-tight leading-tight ${
                isMerged ? "text-white" : isDarkPage ? "text-zinc-100" : "text-stone-900"
              }`}
            >
              Violets&amp;Blues
            </span>
            <span
              className={`text-[10px] font-sans tracking-wide ${
                isMerged ? "text-white/75" : isDarkPage ? "text-zinc-400" : "text-stone-400"
              }`}
            >
              a quiet corner of the world
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav
          className={`hidden md:flex items-center gap-1 text-xs font-medium ${
            isMerged ? "text-white/85" : isDarkPage ? "text-zinc-400" : "text-stone-600"
          }`}
        >
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3 py-1.5 rounded-full flex items-center gap-1.5 transition ${
                  isMerged
                    ? isActive
                      ? "bg-white/20 text-white font-semibold"
                      : "hover:bg-white/15 text-white/85 hover:text-white"
                    : isDarkPage
                    ? isActive
                      ? "bg-zinc-800 text-zinc-100 font-semibold"
                      : "hover:bg-zinc-900 text-zinc-400 hover:text-zinc-100"
                    : isActive
                    ? "bg-stone-200/60 text-stone-900 font-semibold"
                    : "hover:bg-stone-100 text-stone-600 hover:text-stone-900"
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5" />}
                {link.label}
                {link.count !== undefined && link.count > 0 && (
                  <span
                    className={`ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                      isMerged
                        ? "bg-white/25 text-white"
                        : isDarkPage
                        ? "bg-zinc-800 text-zinc-200"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {link.count}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* User Actions & Auth */}
        <div className="flex items-center gap-2 sm:gap-3">
          {user ? (
            <div className="flex items-center gap-2">
              {/* Notification Bell */}
              <Link
                href="/notifications"
                className={`relative p-2 rounded-full transition ${
                  isMerged
                    ? "hover:bg-white/15 text-white/90 hover:text-white"
                    : isDarkPage
                    ? "hover:bg-zinc-800/80 text-zinc-300 hover:text-zinc-100"
                    : "hover:bg-stone-200/60 text-stone-600"
                }`}
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full animate-pulse" />
                )}
              </Link>

              {/* User Identity Pill / Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-full border text-xs transition ${
                    isMerged
                      ? "bg-white/15 hover:bg-white/25 border-white/25 text-white backdrop-blur-xs"
                      : isDarkPage
                      ? "bg-zinc-900 border-zinc-800 hover:border-zinc-700 text-zinc-100"
                      : "bg-white border-stone-200/90 hover:border-stone-300 text-stone-800 sticky-shadow"
                  }`}
                >
                  <span className="text-sm" title={user.country}>
                    {getCountryFlag(user.countryCode)}
                  </span>
                  <span className="font-medium max-w-[120px] truncate">
                    {user.penName}
                  </span>
                  {user.isGuest && (
                    <span
                      className={`text-[10px] px-1 rounded ${
                        isMerged
                          ? "bg-white/20 text-white"
                          : isDarkPage
                          ? "bg-zinc-800 text-zinc-300"
                          : "bg-stone-100 text-stone-500"
                      }`}
                    >
                      Guest
                    </span>
                  )}
                </button>

                {userDropdownOpen && (
                  <div
                    className={`absolute right-0 mt-2 w-56 rounded-xl sticky-shadow py-2 text-xs z-50 border ${
                      isDark
                        ? "bg-zinc-900 border-zinc-800 text-zinc-100"
                        : "bg-white border-stone-200 text-stone-800"
                    }`}
                  >
                    <div
                      className={`px-3 py-2 border-b ${
                        isDark ? "border-zinc-800" : "border-stone-100"
                      }`}
                    >
                      <div
                        className={`text-[10px] uppercase tracking-wider font-semibold ${
                          isDark ? "text-zinc-400" : "text-stone-400"
                        }`}
                      >
                        Public Identity
                      </div>
                      <div
                        className={`font-medium text-sm flex items-center gap-1.5 mt-0.5 ${
                          isDark ? "text-zinc-100" : "text-stone-800"
                        }`}
                      >
                        <span>{getCountryFlag(user.countryCode)}</span>
                        {user.penName}
                      </div>
                      <div
                        className={`text-[11px] mt-1 flex items-center justify-between ${
                          isDark ? "text-zinc-400" : "text-stone-500"
                        }`}
                      >
                        <span>Gratitude Received:</span>
                        <span
                          className={`font-mono font-medium ${
                            isDark ? "text-rose-400" : "text-rose-700"
                          }`}
                        >
                          {user.gratitudeCount} ❤️
                        </span>
                      </div>
                    </div>

                    <div className="py-1">
                      <Link
                        href="/settings"
                        onClick={() => setUserDropdownOpen(false)}
                        className={`flex items-center gap-2 px-3 py-2 transition ${
                          isDark
                            ? "text-zinc-200 hover:bg-zinc-800"
                            : "text-stone-700 hover:bg-stone-50"
                        }`}
                      >
                        <Settings className={`w-3.5 h-3.5 ${isDark ? "text-zinc-400" : "text-stone-400"}`} />
                        Settings & Privacy
                      </Link>

                      {user.isGuest && (
                        <button
                          onClick={() => {
                            setUserDropdownOpen(false);
                            onOpenAuth();
                          }}
                          className={`w-full text-left flex items-center gap-2 px-3 py-2 font-medium transition ${
                            isDark
                              ? "text-amber-300 hover:bg-zinc-800"
                              : "text-amber-800 hover:bg-amber-50"
                          }`}
                        >
                          <Sparkles className={`w-3.5 h-3.5 ${isDark ? "text-amber-400" : "text-amber-600"}`} />
                          Upgrade from Guest
                        </button>
                      )}
                    </div>

                    <div className={`pt-1 border-t ${isDark ? "border-zinc-800" : "border-stone-100"}`}>
                      <button
                        onClick={() => {
                          setUserDropdownOpen(false);
                          onLogout();
                        }}
                        className={`w-full text-left flex items-center gap-2 px-3 py-2 transition ${
                          isDark
                            ? "text-rose-400 hover:bg-zinc-800"
                            : "text-rose-700 hover:bg-rose-50"
                        }`}
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Leave / Log out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition sticky-shadow ${
                isMergedBlue
                  ? "bg-white/95 hover:bg-white text-[#1f43b5] font-semibold"
                  : pathname === "/gratitude"
                  ? "bg-white/95 hover:bg-white text-[#1D1D00] font-semibold"
                  : isMergedDark
                  ? "bg-white/95 hover:bg-white text-zinc-950 font-semibold"
                  : isDarkPage
                  ? "bg-zinc-100 text-zinc-950 hover:bg-white font-semibold"
                  : "bg-stone-800 text-stone-50 hover:bg-stone-900"
              }`}
            >
              Enter / Sign In
            </button>
          )}

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`md:hidden p-1.5 rounded-md transition ${
              isMerged
                ? "text-white/90 hover:text-white hover:bg-white/15"
                : isDarkPage
                ? "text-zinc-300 hover:text-white hover:bg-zinc-800/70"
                : "text-stone-600 hover:text-stone-900"
            }`}
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className={`md:hidden px-4 pt-2 pb-4 space-y-1 text-sm font-medium ${
            pathname === "/gratitude"
              ? "bg-[#1D1D00]/95 backdrop-blur-md border-b border-white/10 text-white"
              : isMergedDark
              ? "bg-zinc-950/95 backdrop-blur-md border-b border-white/10 text-white"
              : isMergedBlue
              ? "bg-[#3b82f6]/90 backdrop-blur-md border-b border-white/15 text-white"
              : isDarkPage
              ? "bg-zinc-950/95 backdrop-blur-md border-b border-zinc-800 text-zinc-200"
              : "bg-[#FAF8F5] border-b border-stone-200"
          }`}
        >
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center justify-between px-3 py-2 rounded-md ${
                isMerged
                  ? pathname === link.href
                    ? "bg-white/20 text-white font-semibold"
                    : "text-white/85 hover:bg-white/10"
                  : isDarkPage
                  ? pathname === link.href
                    ? "bg-zinc-800 text-white font-semibold"
                    : "text-zinc-300 hover:bg-zinc-900"
                  : pathname === link.href
                  ? "bg-stone-200/80 text-stone-900 font-semibold"
                  : "text-stone-600 hover:bg-stone-100"
              }`}
            >
              <span>{link.label}</span>
              {link.count !== undefined && link.count > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-mono ${
                    isMerged
                      ? "bg-white/25 text-white"
                      : isDarkPage
                      ? "bg-zinc-800 text-zinc-200"
                      : "bg-rose-100 text-rose-800"
                  }`}
                >
                  {link.count} ❤️
                </span>
              )}
            </Link>
          ))}
          {user && (
            <Link
              href="/settings"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2 px-3 py-2 rounded-md ${
                isMerged
                  ? "text-white/85 hover:bg-white/10"
                  : isDarkPage
                  ? "text-zinc-300 hover:bg-zinc-900"
                  : "text-stone-600 hover:bg-stone-100"
              }`}
            >
              <Settings className="w-4 h-4" />
              Settings & Privacy
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
