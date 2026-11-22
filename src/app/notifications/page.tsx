"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Bell,
  CheckCircle2,
  Trash2,
  ArrowRight,
  Flame,
  Award,
  Sparkles,
  Check,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { notificationService } from "@/lib/services/notificationService";
import { NotificationItem } from "@/types";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    setNotifications(notificationService.getNotifications());
  }, []);

  const handleMarkAllRead = () => {
    const updated = notificationService.markAllAsRead();
    setNotifications(updated);
  };

  const handleMarkSingleRead = (id: string) => {
    const updated = notificationService.markAsRead(id);
    setNotifications(updated);
  };

  const handleDeleteSingle = (id: string) => {
    const list = notificationService.deleteNotification(id);
    setNotifications(list);
  };

  const handleClearAll = () => {
    notificationService.clearAll();
    setNotifications([]);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
                <Bell className="w-3.5 h-3.5 text-emerald-600" />
                Notification Center
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-slate-900 mt-1">
                Platform Notifications
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Updates regarding your preparation streak, completed mock evaluations, and plan deadlines.
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <button
                onClick={handleMarkAllRead}
                className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold transition-colors"
              >
                Mark all as read
              </button>
              <button
                onClick={handleClearAll}
                className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-red-50 hover:text-red-600 text-slate-500 font-semibold transition-colors"
              >
                Clear all
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs divide-y divide-slate-100 overflow-hidden">
          {notifications.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs">
              No notifications in your inbox.
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`p-5 flex flex-wrap items-center justify-between gap-4 transition-colors ${
                  !n.read ? "bg-emerald-50/30" : "hover:bg-slate-50/50"
                }`}
              >
                <div className="flex items-start gap-3.5 max-w-2xl">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      n.type === "plan"
                        ? "bg-amber-100 text-amber-700"
                        : n.type === "interview"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {n.type === "plan" ? (
                      <Flame className="w-4 h-4" />
                    ) : n.type === "interview" ? (
                      <Award className="w-4 h-4" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs md:text-sm font-bold text-slate-900">{n.title}</h4>
                      {!n.read && (
                        <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {n.message}
                    </p>
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      {new Date(n.createdAt).toLocaleDateString()} at {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  {!n.read && (
                    <button
                      onClick={() => handleMarkSingleRead(n.id)}
                      className="p-1.5 text-slate-400 hover:text-emerald-700 rounded-lg hover:bg-slate-100"
                      title="Mark as read"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  )}

                  {n.actionUrl && (
                    <Link
                      href={n.actionUrl}
                      className="flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-700 font-semibold transition-colors"
                    >
                      View Details <ArrowRight className="w-3 h-3" />
                    </Link>
                  )}

                  <button
                    onClick={() => handleDeleteSingle(n.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-100"
                    title="Delete notification"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}
