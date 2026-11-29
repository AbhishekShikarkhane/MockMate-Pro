"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Search,
  Video,
  Sparkles,
  Menu,
  CheckCircle2,
  Trash2,
  ArrowRight,
  ExternalLink,
  User as UserIcon,
  LogOut,
  Settings,
  Building2,
  Briefcase,
  FileQuestion,
  UserCheck,
} from "lucide-react";
import { notificationService } from "@/lib/services/notificationService";
import { authService } from "@/lib/services/authService";
import { questionService } from "@/lib/services/questionService";
import { companyService } from "@/lib/services/companyService";
import { jobRoleService } from "@/lib/services/jobRoleService";
import { useAI } from "@/context/AIContext";
import { NotificationItem, Company, JobRole, InterviewQuestion, User } from "@/types";

interface HeaderProps {
  onOpenMobileSidebar?: () => void;
  collapsed?: boolean;
}

export function Header({ onOpenMobileSidebar, collapsed }: HeaderProps) {
  const router = useRouter();
  const { isGeminiAvailable, isLoading: isAiLoading } = useAI();
  const [mounted, setMounted] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Global search state
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [matchingQuestions, setMatchingQuestions] = useState<InterviewQuestion[]>([]);
  const [matchingCompanies, setMatchingCompanies] = useState<Company[]>([]);
  const [matchingRoles, setMatchingRoles] = useState<JobRole[]>([]);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    setNotifications(notificationService.getNotifications());
    setCurrentUser(authService.getCurrentUser());
  }, []);

  // Handle global search typing
  useEffect(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      setMatchingQuestions([]);
      setMatchingCompanies([]);
      setMatchingRoles([]);
      return;
    }

    const allQs = questionService.getQuestions();
    const allCompanies = companyService.getCompanies();
    const allRoles = jobRoleService.getJobRoles();

    setMatchingQuestions(
      allQs.filter((item) => item.text.toLowerCase().includes(q) || item.tags.some((t) => t.toLowerCase().includes(q))).slice(0, 3)
    );
    setMatchingCompanies(
      allCompanies.filter((c) => c.name.toLowerCase().includes(q) || c.industry.toLowerCase().includes(q)).slice(0, 3)
    );
    setMatchingRoles(
      allRoles.filter((r) => r.title.toLowerCase().includes(q) || r.requiredSkills.some((s) => s.toLowerCase().includes(q))).slice(0, 3)
    );
  }, [searchQuery]);

  // Click outside listener for search and menus
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setShowSearchResults(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAllRead = () => {
    const updated = notificationService.markAllAsRead();
    setNotifications(updated);
  };

  const handleClearAll = () => {
    notificationService.clearAll();
    setNotifications([]);
  };

  const handleLogout = () => {
    authService.logout();
    router.push("/login");
  };

  const handleSwitchToDemo = () => {
    const demo = authService.loginAsDemo();
    setCurrentUser(demo);
    setShowUserMenu(false);
    window.location.reload();
  };

  const hasSearchMatches = matchingQuestions.length > 0 || matchingCompanies.length > 0 || matchingRoles.length > 0;

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 lg:px-8 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      {/* Left: Mobile hamburger & Global quick-search */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open mobile menu"
          suppressHydrationWarning
          className="flex md:hidden items-center justify-center w-9 h-9 rounded-lg text-slate-600 hover:bg-slate-100"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div ref={searchContainerRef} className="relative hidden sm:block w-48 lg:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setShowSearchResults(true);
            }}
            onFocus={() => setShowSearchResults(true)}
            placeholder="Search questions, companies, roles, skills..."
            suppressHydrationWarning
            className="w-full pl-9 pr-3 py-1.5 text-xs md:text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-700 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
          />

          {/* Search Dropdown Results Palette */}
          {showSearchResults && searchQuery.trim() && (
            <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50 divide-y divide-slate-100 text-xs animate-fade-in max-h-96 overflow-y-auto">
              {!hasSearchMatches ? (
                <div className="p-4 text-center text-slate-400">
                  No matching questions, companies, or roles found for "{searchQuery}".
                </div>
              ) : (
                <>
                  {matchingRoles.length > 0 && (
                    <div className="p-3">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">
                        Job Roles
                      </span>
                      <div className="space-y-1">
                        {matchingRoles.map((r) => (
                          <Link
                            key={r.id}
                            href="/job-roles"
                            onClick={() => setShowSearchResults(false)}
                            className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 text-slate-800 transition-colors"
                          >
                            <span className="font-semibold">{r.title} ({r.companyName})</span>
                            <span className="text-[10px] text-emerald-700 font-bold">{r.difficulty}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {matchingCompanies.length > 0 && (
                    <div className="p-3">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">
                        Companies
                      </span>
                      <div className="space-y-1">
                        {matchingCompanies.map((c) => (
                          <Link
                            key={c.id}
                            href="/companies"
                            onClick={() => setShowSearchResults(false)}
                            className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 text-slate-800 transition-colors"
                          >
                            <span className="font-semibold">{c.name}</span>
                            <span className="text-[10px] text-slate-400">{c.industry}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {matchingQuestions.length > 0 && (
                    <div className="p-3">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">
                        Questions
                      </span>
                      <div className="space-y-1">
                        {matchingQuestions.map((q) => (
                          <Link
                            key={q.id}
                            href="/question-generator"
                            onClick={() => setShowSearchResults(false)}
                            className="block p-2 rounded-lg hover:bg-slate-50 text-slate-800 transition-colors line-clamp-1"
                          >
                            {q.text}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Actions, notifications, avatar */}
      <div className="flex items-center gap-3">
        {/* Global Automatic AI Capability Indicator */}
        {mounted && (
          <span
            data-testid="header-ai-status"
            title={
              isGeminiAvailable
                ? "Google Gemini AI is automatically active via server configuration"
                : "Running on Local Deterministic Engine (configure GEMINI_API_KEY on server for live LLM)"
            }
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
              isAiLoading
                ? "bg-slate-50 text-slate-500 border-slate-200"
                : isGeminiAvailable
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-slate-100 text-slate-600 border-slate-200"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isGeminiAvailable ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
              }`}
            />
            {isAiLoading ? "Checking AI..." : isGeminiAvailable ? "Gemini AI Ready" : "Local Engine"}
          </span>
        )}

        {/* Quick Start AI Video Interview */}
        <Link
          href="/video-interview"
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs md:text-sm font-semibold shadow-xs shadow-emerald-600/30 transition-all hover:shadow-md hover:shadow-emerald-600/20 active:scale-98"
        >
          <Video className="w-4 h-4" />
          <span className="hidden sm:inline">Start AI Interview</span>
          <span className="sm:hidden">Start AI</span>
        </Link>

        {/* Notification bell & popover */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowNotifMenu(!showNotifMenu);
              setShowUserMenu(false);
            }}
            aria-label="View notifications"
            suppressHydrationWarning
            className="relative flex items-center justify-center w-9 h-9 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-600 ring-2 ring-white" />
            )}
          </button>

          {showNotifMenu && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden animate-fade-in">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50/60">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-semibold text-slate-800">Notifications</h4>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs">
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="text-emerald-700 hover:text-emerald-800 font-medium hover:underline"
                    >
                      Mark read
                    </button>
                  )}
                  {notifications.length > 0 && (
                    <button
                      onClick={handleClearAll}
                      className="text-slate-400 hover:text-red-600 transition-colors"
                      title="Clear all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <div className="py-8 text-center text-slate-400 text-sm">
                    No notifications right now
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-3.5 hover:bg-slate-50 transition-colors ${
                        !n.read ? "bg-emerald-50/40" : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h5 className="text-xs font-semibold text-slate-800">{n.title}</h5>
                        {!n.read && (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0 mt-1" />
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {n.message}
                      </p>
                      {n.actionUrl && (
                        <Link
                          href={n.actionUrl}
                          onClick={() => setShowNotifMenu(false)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:text-emerald-800 mt-2"
                        >
                          View Details <ArrowRight className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="p-2 border-t border-slate-100 bg-slate-50 text-center">
                <Link
                  href="/notifications"
                  onClick={() => setShowNotifMenu(false)}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  View all notifications
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* User Avatar with Dropdown Menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowUserMenu(!showUserMenu);
              setShowNotifMenu(false);
            }}
            className="flex items-center gap-2 pl-2 border-l border-slate-200 focus:outline-none"
            aria-label="User Account Menu"
            suppressHydrationWarning
          >
            <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-semibold flex items-center justify-center text-xs overflow-hidden ring-2 ring-emerald-100">
              {mounted && currentUser?.avatarUrl ? (
                <img src={currentUser.avatarUrl} alt="User" className="w-full h-full object-cover" />
              ) : (
                <span>{mounted && currentUser?.name ? currentUser.name.charAt(0) : "U"}</span>
              )}
            </div>
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden animate-fade-in text-xs">
              <div className="p-3.5 border-b border-slate-100 bg-slate-50/60">
                <p className="font-bold text-slate-900 truncate">{mounted && currentUser?.name ? currentUser.name : "Student User"}</p>
                <p className="text-[11px] text-slate-500 truncate">{mounted && currentUser?.email ? currentUser.email : "student@college.edu"}</p>
                <span className="inline-block mt-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                  {mounted && currentUser?.college ? currentUser.college : "NIT Surathkal"}
                </span>
              </div>

              <div className="p-1 space-y-0.5">
                <Link
                  href="/profile"
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-50 font-medium"
                >
                  <UserIcon className="w-4 h-4 text-slate-400" /> Candidate Profile
                </Link>
                <Link
                  href="/settings"
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-50 font-medium"
                >
                  <Settings className="w-4 h-4 text-slate-400" /> Settings & API Keys
                </Link>
                <button
                  onClick={handleSwitchToDemo}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-emerald-700 hover:bg-emerald-50 font-semibold"
                >
                  <UserCheck className="w-4 h-4 text-emerald-600" /> Switch to Demo Profile
                </button>
              </div>

              <div className="p-1 border-t border-slate-100">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-red-600 hover:bg-red-50 font-semibold transition-colors"
                >
                  <LogOut className="w-4 h-4" /> Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
