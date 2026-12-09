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
  const isGrayscale = pathname === "/resources";

  return (
    <header
      className={`z-40 transition-all ${
        isMergedBlue
          ? "relative bg-transparent"
          : isGrayscale
          ? "sticky top-0 bg-white/90 backdrop-blur-md border-b border-zinc-200/80"
          : "sticky top-0 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-stone-200/80"
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Brand Logo & Wordmark */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition ${
              isMergedBlue
                ? "bg-white/15 border border-white/25 text-white group-hover:bg-white/25"
                : isGrayscale
                ? "bg-zinc-100 border border-zinc-200 text-zinc-700 group-hover:bg-zinc-200"
                : "bg-rose-100/80 border border-rose-200/60 text-rose-900 group-hover:bg-rose-200/80"
            }`}
          >
            <Heart
              className={`w-4 h-4 ${
                isMergedBlue
                  ? "text-white fill-white/30"
                  : isGrayscale
                  ? "text-zinc-700 fill-zinc-300/60"
                  : "text-rose-700 fill-rose-500/40"
              }`}
            />
          </div>
          <div className="flex flex-col">
            <span
              className={`font-sans text-lg font-semibold tracking-tight leading-tight ${
                isMergedBlue ? "text-white" : isGrayscale ? "text-zinc-900" : "text-stone-900"
              }`}
            >
              Violets and Blues
            </span>
            <span
              className={`text-[10px] font-sans tracking-wide ${
                isMergedBlue ? "text-white/75" : isGrayscale ? "text-zinc-400" : "text-stone-400"
              }`}
            >
              a quiet corner of the world
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav
          className={`hidden md:flex items-center gap-1 text-xs font-medium ${
            isMergedBlue ? "text-white/85" : isGrayscale ? "text-zinc-600" : "text-stone-600"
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
                  isMergedBlue
                    ? isActive
                      ? "bg-white/20 text-white font-semibold"
                      : "hover:bg-white/15 text-white/85 hover:text-white"
                    : isGrayscale
                    ? isActive
                      ? "bg-zinc-200/70 text-zinc-900 font-semibold"
                      : "hover:bg-zinc-100 text-zinc-600 hover:text-zinc-900"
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
                      isMergedBlue
                        ? "bg-white/25 text-white"
                        : isGrayscale
                        ? "bg-zinc-200 text-zinc-800"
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
                  isMergedBlue
                    ? "hover:bg-white/15 text-white/90 hover:text-white"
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
                    isMergedBlue
                      ? "bg-white/15 hover:bg-white/25 border-white/25 text-white backdrop-blur-xs"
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
                        isMergedBlue ? "bg-white/20 text-white" : "bg-stone-100 text-stone-500"
                      }`}
                    >
                      Guest
                    </span>
                  )}
                </button>

                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white border border-stone-200 rounded-xl sticky-shadow py-2 text-xs z-50">
                    <div className="px-3 py-2 border-b border-stone-100">
                      <div className="text-[10px] text-stone-400 uppercase tracking-wider font-semibold">
                        Public Identity
                      </div>
                      <div className="font-medium text-stone-800 text-sm flex items-center gap-1.5 mt-0.5">
                        <span>{getCountryFlag(user.countryCode)}</span>
                        {user.penName}
                      </div>
                      <div className="text-[11px] text-stone-500 mt-1 flex items-center justify-between">
                        <span>Gratitude Received:</span>
                        <span className="font-mono font-medium text-rose-700">
                          {user.gratitudeCount} ❤️
                        </span>
                      </div>
                    </div>

                    <div className="py-1">
                      <Link
                        href="/settings"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 text-stone-700 hover:bg-stone-50 transition"
                      >
                        <Settings className="w-3.5 h-3.5 text-stone-400" />
                        Settings & Privacy
                      </Link>

                      {user.isGuest && (
                        <button
                          onClick={() => {
                            setUserDropdownOpen(false);
                            onOpenAuth();
                          }}
                          className="w-full text-left flex items-center gap-2 px-3 py-2 text-amber-800 hover:bg-amber-50 font-medium transition"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                          Upgrade from Guest
                        </button>
                      )}
                    </div>

                    <div className="pt-1 border-t border-stone-100">
                      <button
                        onClick={() => {
                          setUserDropdownOpen(false);
                          onLogout();
                        }}
                        className="w-full text-left flex items-center gap-2 px-3 py-2 text-rose-700 hover:bg-rose-50 transition"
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
                  : isGrayscale
                  ? "bg-zinc-900 text-white hover:bg-zinc-800"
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
              isMergedBlue
                ? "text-white/90 hover:text-white hover:bg-white/15"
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
            isMergedBlue
              ? "bg-[#3b82f6]/90 backdrop-blur-md border-b border-white/15 text-white"
              : "bg-[#FAF8F5] border-b border-stone-200"
          }`}
        >
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center justify-between px-3 py-2 rounded-md ${
                isMergedBlue
                  ? pathname === link.href
                    ? "bg-white/20 text-white font-semibold"
                    : "text-white/85 hover:bg-white/10"
                  : pathname === link.href
                  ? "bg-stone-200/80 text-stone-900 font-semibold"
                  : "text-stone-600 hover:bg-stone-100"
              }`}
            >
              <span>{link.label}</span>
              {link.count !== undefined && link.count > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-mono ${
                    isMergedBlue ? "bg-white/25 text-white" : "bg-rose-100 text-rose-800"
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
                isMergedBlue
                  ? "text-white/85 hover:bg-white/10"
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
