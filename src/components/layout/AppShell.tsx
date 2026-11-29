"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { authService } from "@/lib/services/authService";

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isAuthVerified, setIsAuthVerified] = useState(false);

  useEffect(() => {
    // Guard protected layout: check authenticated session
    if (!authService.isAuthenticated()) {
      router.replace("/login");
    } else {
      setIsAuthVerified(true);
    }
  }, [router]);

  // Prevent exposing protected dashboard/application content while unauthenticated
  if (!isAuthVerified) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center space-y-3">
        <div className="w-9 h-9 rounded-full border-3 border-emerald-600 border-t-transparent animate-spin" />
        <p className="text-xs font-semibold text-slate-500">Verifying session...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Sidebar */}
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {/* Main Wrapper */}
      <div
        className={`flex-1 min-w-0 flex flex-col min-h-screen transition-all duration-300 ease-in-out ${
          collapsed ? "md:pl-20" : "md:pl-64"
        }`}
      >
        <Header
          onOpenMobileSidebar={() => setMobileOpen(true)}
          collapsed={collapsed}
        />

        <main className="flex-1 min-w-0 p-4 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
