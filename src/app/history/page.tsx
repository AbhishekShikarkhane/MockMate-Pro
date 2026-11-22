"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  History,
  Search,
  Video,
  Award,
  Clock,
  ArrowRight,
  Filter,
  CheckCircle2,
  Calendar,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { interviewService } from "@/lib/services/interviewService";
import { InterviewSession } from "@/types";

export default function HistoryPage() {
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all");

  useEffect(() => {
    setSessions(interviewService.getSessions());
  }, []);

  const handleDeleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = interviewService.deleteSession(id);
    setSessions(updated);
  };

  const filtered = sessions.filter((s) => {
    const matchesSearch =
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.jobRole.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = filterType === "all" || s.interactionMode === filterType;
    return matchesSearch && matchesType;
  });

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
            <History className="w-3.5 h-3.5 text-emerald-600" />
            Interview History
          </div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 mt-1">
            Completed Mock Interview Sessions
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Review your past mock sessions, transcripts, AI evaluations, and score trends.
          </p>

          {/* Search & Filters */}
          <div className="flex flex-wrap items-center gap-3 mt-4 pt-4 border-t border-slate-100 text-xs">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search history by company, role, session title..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-medium">Mode:</span>
              {["all", "video", "voice", "text"].map((m) => (
                <button
                  key={m}
                  onClick={() => setFilterType(m)}
                  className={`px-3 py-1.5 rounded-xl font-medium capitalize transition-all ${
                    filterType === m
                      ? "bg-emerald-600 text-white shadow-2xs"
                      : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Sessions List */}
        <div className="space-y-3">
          {sessions.length === 0 ? (
            <div className="p-12 bg-white rounded-2xl border border-slate-200 text-center space-y-3">
              <History className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-sm font-bold text-slate-700">No interview sessions recorded yet</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Practice technical questions, conduct video mock interviews, or rehearse HR behavioral answers to start tracking your interview transcripts and score breakdowns.
              </p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <Link
                  href="/video-interview"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-2xs transition-all"
                >
                  Start Video Mock Interview
                </Link>
                <Link
                  href="/practice"
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors"
                >
                  Practice Questions
                </Link>
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 bg-white rounded-2xl border border-slate-200 text-center text-slate-400 text-xs">
              No interview sessions matching your query.
            </div>
          ) : (
            filtered.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-4 p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-all"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-800 font-bold flex items-center justify-center shrink-0 text-base">
                    {s.company.charAt(0)}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200/60">
                        {s.interactionMode.toUpperCase()}
                      </span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs text-slate-500 font-medium">{s.company}</span>
                    </div>

                    <h3 className="text-sm md:text-base font-bold text-slate-900 mt-1">
                      {s.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Role: {s.jobRole} • Duration: {Math.round(s.durationSeconds / 60)} mins • Date: {new Date(s.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="text-lg font-extrabold text-emerald-700">
                      {s.overallScore || 85}%
                    </span>
                    <p className="text-[10px] text-slate-400">Score</p>
                  </div>

                  <Link
                    href={`/evaluation/${s.id}`}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs shadow-emerald-600/30 transition-all"
                  >
                    View Scorecard <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  <button
                    onClick={(e) => handleDeleteSession(s.id, e)}
                    className="p-2 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-50 transition-colors"
                    title="Delete record"
                  >
                    <Trash2 className="w-4 h-4" />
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
