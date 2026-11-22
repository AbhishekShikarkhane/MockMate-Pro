"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  CalendarCheck2,
  Sparkles,
  PlayCircle,
  Video,
  Building2,
  Briefcase,
  FileText,
  BarChart3,
  History,
  Bell,
  Settings,
  User,
  ChevronLeft,
  ChevronRight,
  LogOut,
  BrainCircuit,
} from "lucide-react";
import { authService } from "@/lib/services/authService";
import { profileService } from "@/lib/services/profileService";
import { User as UserType } from "@/types";

interface SidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function Sidebar({
  collapsed = false,
  onToggleCollapse,
  mobileOpen = false,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);

  useEffect(() => {
    setCurrentUser(authService.getCurrentUser());
  }, [pathname]);

  const handleLogout = () => {
    authService.logout();
    router.push("/login");
  };

  const navSections = [
    {
      title: "OVERVIEW",
      items: [
        { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      ],
    },
    {
      title: "PREPARATION",
      items: [
        { label: "Preparation Plans", href: "/preparation-plans", icon: CalendarCheck2 },
        { label: "AI Question Generator", href: "/question-generator", icon: Sparkles },
        { label: "Interview Practice", href: "/practice", icon: PlayCircle },
        {
          label: "Video Interview",
          href: "/video-interview",
          icon: Video,
          badge: "AI Live",
        },
      ],
    },
    {
      title: "CAREER",
      items: [
        { label: "Companies", href: "/companies", icon: Building2 },
        { label: "Job Roles", href: "/job-roles", icon: Briefcase },
        { label: "Resume", href: "/resume", icon: FileText },
      ],
    },
    {
      title: "PERFORMANCE",
      items: [
        { label: "Analytics", href: "/analytics", icon: BarChart3 },
        { label: "Interview History", href: "/history", icon: History },
      ],
    },
    {
      title: "ACCOUNT",
      items: [
        { label: "Notifications", href: "/notifications", icon: Bell },
        { label: "Settings", href: "/settings", icon: Settings },
      ],
    },
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs md:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col bg-white border-r border-slate-200 transition-all duration-300 ease-in-out ${
          collapsed ? "w-20" : "w-64"
        } ${mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-slate-100">
          <Link
            href="/dashboard"
            className="flex items-center gap-3 overflow-hidden text-slate-900 font-bold group"
          >
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-600/30 shrink-0">
              <BrainCircuit className="w-5 h-5 transition-transform group-hover:scale-105" />
            </div>
            {!collapsed && (
              <div className="flex flex-col">
                <span className="text-base font-semibold tracking-tight text-slate-900 flex items-center gap-1.5">
                  MockMate <span className="text-xs px-1.5 py-0.5 rounded-sm bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200/60">PRO</span>
                </span>
                <span className="text-[11px] font-normal text-slate-400">AI Interview Platform</span>
              </div>
            )}
          </Link>

          {/* Collapse button on desktop */}
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Toggle sidebar"
            suppressHydrationWarning
            className="hidden md:flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation list */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {navSections.map((section, idx) => (
            <div key={idx} className="space-y-1">
              {!collapsed && (
                <div className="px-3 pb-1 text-[11px] font-semibold text-slate-400 tracking-wider">
                  {section.title}
                </div>
              )}
              {section.items.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onCloseMobile}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group ${
                      isActive
                        ? "bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200/80 shadow-xs"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                    }`}
                  >
                    <Icon
                      className={`w-5 h-5 shrink-0 transition-colors ${
                        isActive
                          ? "text-emerald-600"
                          : "text-slate-400 group-hover:text-slate-600"
                      }`}
                    />
                    {!collapsed && (
                      <span className="flex-1 truncate">{item.label}</span>
                    )}
                    {!collapsed && item.badge && (
                      <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-full bg-emerald-600 text-white animate-pulse">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>

        {/* Bottom Profile card & Logout */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/60 space-y-2">
          <Link
            href="/profile"
            className="flex items-center gap-3 p-2 rounded-xl hover:bg-white hover:shadow-xs transition-all border border-transparent hover:border-slate-200"
          >
            <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-800 font-semibold flex items-center justify-center shrink-0 border border-emerald-200 text-sm overflow-hidden">
              {currentUser?.avatarUrl ? (
                <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-full h-full object-cover" />
              ) : (
                <User className="w-4 h-4" />
              )}
            </div>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-800 truncate">
                  {currentUser?.name || "Student User"}
                </p>
                <p className="text-xs text-slate-400 truncate">
                  {currentUser?.college || "NIT Surathkal"}
                </p>
              </div>
            )}
          </Link>

          {!collapsed && (
            <button
              type="button"
              onClick={handleLogout}
              suppressHydrationWarning
              className="w-full flex items-center justify-center gap-2 py-1.5 px-3 rounded-lg text-xs font-semibold text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
