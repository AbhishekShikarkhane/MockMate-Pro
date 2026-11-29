"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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
  FileText,
  RotateCcw,
  AlertTriangle,
  HelpCircle,
  X,
  Eye,
  Building2,
  Briefcase,
  Layers,
  ChevronDown,
  Sparkles,
  BarChart3,
  SlidersHorizontal,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { interviewService } from "@/lib/services/interviewService";
import { authService } from "@/lib/services/authService";
import { InterviewSession, InterviewAnswer } from "@/types";

function HistoryPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialSessionId = searchParams?.get("sessionId");

  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusTab, setStatusTab] = useState<"completed" | "all" | "in-progress" | "abandoned">("completed"); // Default to completed (HIST-002)
  const [companyFilter, setCompanyFilter] = useState("all");
  const [trackFilter, setTrackFilter] = useState("all");
  const [modeFilter, setModeFilter] = useState("all");
  const [scoreRangeFilter, setScoreRangeFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "highest_score" | "lowest_score" | "longest" | "shortest">("newest");

  // Detail Drawer and Delete Modal state
  const [selectedSessionForDetails, setSelectedSessionForDetails] = useState<InterviewSession | null>(null);
  const [sessionToDelete, setSessionToDelete] = useState<InterviewSession | null>(null);

  // Load sessions from storage on mount
  useEffect(() => {
    const list = interviewService.getSessions();
    setSessions(list);
    setIsLoaded(true);

    if (initialSessionId) {
      const found = list.find((s) => s.id === initialSessionId);
      if (found) {
        setSelectedSessionForDetails(found);
      }
    }
  }, [initialSessionId]);

  // Handle session deletion (HIST-007)
  const handleConfirmDelete = () => {
    if (!sessionToDelete) return;
    const updated = interviewService.deleteSession(sessionToDelete.id);
    setSessions(updated);
    if (selectedSessionForDetails?.id === sessionToDelete.id) {
      setSelectedSessionForDetails(null);
    }
    setSessionToDelete(null);
  };

  // Distinct lists for filter dropdowns
  const availableCompanies = useMemo(() => {
    const set = new Set<string>();
    sessions.forEach((s) => {
      if (s.company) set.add(s.company);
    });
    return Array.from(set).sort();
  }, [sessions]);

  const availableTracks = useMemo(() => {
    const set = new Set<string>();
    sessions.forEach((s) => {
      if (s.interviewType) set.add(s.interviewType);
    });
    return Array.from(set).sort();
  }, [sessions]);

  // Counts by status
  const statusCounts = useMemo(() => {
    const completed = sessions.filter((s) => s.status === "completed").length;
    const inProgress = sessions.filter((s) => s.status === "in-progress").length;
    const abandoned = sessions.filter((s) => s.status === "abandoned").length;
    return {
      completed,
      inProgress,
      abandoned,
      all: sessions.length,
    };
  }, [sessions]);

  // Overall aggregate metrics
  const completedSessions = useMemo(() => sessions.filter((s) => s.status === "completed"), [sessions]);
  const averageScore = useMemo(() => {
    const scoredSessions = completedSessions.filter((s) => {
      if (typeof s.overallScore !== "number") return false;
      if (s.answers && s.answers.length > 0 && s.answers.every((a) => a.skipped || a.status === "SKIPPED")) {
        return false;
      }
      return true;
    });
    if (scoredSessions.length === 0) return null;
    const sum = scoredSessions.reduce((acc, s) => acc + (s.overallScore || 0), 0);
    return Math.round(sum / scoredSessions.length);
  }, [completedSessions]);

  const latestSessionDate = useMemo(() => {
    if (sessions.length === 0) return null;
    const sorted = [...sessions].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return new Date(sorted[0].createdAt).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }, [sessions]);

  // Filter and Sort Pipeline
  const filteredAndSortedSessions = useMemo(() => {
    return sessions
      .filter((s) => {
        // Status Tab filter (HIST-002: Default completed tab excludes in-progress and abandoned)
        if (statusTab !== "all" && s.status !== statusTab) {
          return false;
        }

        // Company filter (HIST-003)
        if (companyFilter !== "all" && s.company.toLowerCase() !== companyFilter.toLowerCase()) {
          return false;
        }

        // Track filter (HIST-004)
        if (trackFilter !== "all" && s.interviewType.toLowerCase() !== trackFilter.toLowerCase()) {
          return false;
        }

        // Mode filter
        if (modeFilter !== "all" && s.interactionMode.toLowerCase() !== modeFilter.toLowerCase()) {
          return false;
        }

        // Score range filter
        if (scoreRangeFilter !== "all") {
          const score = s.overallScore ?? -1;
          if (scoreRangeFilter === "high" && score < 75) return false;
          if (scoreRangeFilter === "mid" && (score < 50 || score >= 75)) return false;
          if (scoreRangeFilter === "low" && (score < 0 || score >= 50)) return false;
        }

        // Search query filter (HIST-005)
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchesTitle = s.title.toLowerCase().includes(q);
          const matchesCompany = s.company.toLowerCase().includes(q);
          const matchesRole = s.jobRole.toLowerCase().includes(q);
          const matchesType = s.interviewType.toLowerCase().includes(q);
          const matchesTag = s.questions?.some((qu) => qu.tags?.some((t) => t.toLowerCase().includes(q)));
          if (!matchesTitle && !matchesCompany && !matchesRole && !matchesType && !matchesTag) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "newest") {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        if (sortBy === "oldest") {
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        }
        if (sortBy === "highest_score") {
          return (b.overallScore ?? -1) - (a.overallScore ?? -1);
        }
        if (sortBy === "lowest_score") {
          return (a.overallScore ?? 999) - (b.overallScore ?? 999);
        }
        if (sortBy === "longest") {
          return b.durationSeconds - a.durationSeconds;
        }
        if (sortBy === "shortest") {
          return a.durationSeconds - b.durationSeconds;
        }
        return 0;
      });
  }, [sessions, statusTab, companyFilter, trackFilter, modeFilter, scoreRangeFilter, searchQuery, sortBy]);

  // Semantic score badge color helper (HIST-009)
  const getScoreBadgeProps = (score?: number) => {
    if (score === undefined || score === null) {
      return {
        badge: "bg-slate-100 text-slate-500 border-slate-200",
        label: "Pending",
      };
    }
    if (score >= 75) {
      return {
        badge: "bg-emerald-50 text-emerald-800 border-emerald-200/80",
        label: `${score}%`,
      };
    }
    if (score >= 50) {
      return {
        badge: "bg-amber-50 text-amber-800 border-amber-200/80",
        label: `${score}%`,
      };
    }
    return {
      badge: "bg-rose-50 text-rose-800 border-rose-200/80",
      label: `${score}%`,
    };
  };

  // Reset filters helper
  const handleResetFilters = () => {
    setSearchQuery("");
    setStatusTab("completed");
    setCompanyFilter("all");
    setTrackFilter("all");
    setModeFilter("all");
    setScoreRangeFilter("all");
    setSortBy("newest");
  };

  const isFilterActive =
    searchQuery.trim().length > 0 ||
    companyFilter !== "all" ||
    trackFilter !== "all" ||
    modeFilter !== "all" ||
    scoreRangeFilter !== "all" ||
    sortBy !== "newest" ||
    statusTab !== "completed";

  return (
    <AppShell>
      <div className="space-y-6 max-w-full overflow-x-hidden">
        {/* Header Section */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
                <History className="w-3.5 h-3.5 text-emerald-600" />
                Interview History
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-slate-900 mt-1">
                Mock Interview Sessions & Evaluations
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Audit past mock interviews, transcripts, AI evaluations, performance trends, and study plans.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <Link
                href="/video-interview"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs shadow-emerald-600/30 transition-all"
              >
                <Video className="w-3.5 h-3.5" /> Start Video Mock
              </Link>
              <Link
                href="/practice"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-500" /> Practice Questions
              </Link>
            </div>
          </div>

          {/* User-Scoped Live Stats Bar (Phase 3) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5 pt-4 border-t border-slate-100">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Total Attempts
              </span>
              <span className="text-xl font-bold text-slate-900 mt-0.5 block" data-testid="stat-total-attempts">
                {sessions.length}
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Completed
              </span>
              <span className="text-xl font-bold text-emerald-700 mt-0.5 block" data-testid="stat-completed-count">
                {completedSessions.length}
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Average Score
              </span>
              <span className="text-xl font-bold text-slate-900 mt-0.5 block" data-testid="stat-average-score">
                {averageScore !== null ? `${averageScore}%` : "--"}
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Latest Interview
              </span>
              <span className="text-sm font-bold text-slate-800 mt-1 block truncate" data-testid="stat-latest-date">
                {latestSessionDate || "None recorded"}
              </span>
            </div>
          </div>
        </div>

        {/* Status Tabs (HIST-002: Excludes in-progress and abandoned from primary completed list) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-white rounded-xl border border-slate-200/90 shadow-2xs text-xs font-semibold">
            <button
              onClick={() => setStatusTab("completed")}
              data-testid="tab-completed"
              className={`px-3 py-1.5 rounded-lg transition-all ${statusTab === "completed"
                ? "bg-emerald-600 text-white shadow-2xs font-bold"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
            >
              Completed ({statusCounts.completed})
            </button>
            <button
              onClick={() => setStatusTab("in-progress")}
              data-testid="tab-in-progress"
              className={`px-3 py-1.5 rounded-lg transition-all ${statusTab === "in-progress"
                ? "bg-emerald-600 text-white shadow-2xs font-bold"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
            >
              In Progress ({statusCounts.inProgress})
            </button>
            <button
              onClick={() => setStatusTab("abandoned")}
              data-testid="tab-abandoned"
              className={`px-3 py-1.5 rounded-lg transition-all ${statusTab === "abandoned"
                ? "bg-emerald-600 text-white shadow-2xs font-bold"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
            >
              Abandoned ({statusCounts.abandoned})
            </button>
            <button
              onClick={() => setStatusTab("all")}
              data-testid="tab-all"
              className={`px-3 py-1.5 rounded-lg transition-all ${statusTab === "all"
                ? "bg-emerald-600 text-white shadow-2xs font-bold"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
            >
              All Sessions ({statusCounts.all})
            </button>
          </div>

          {/* Reset Filters CTA when active */}
          {isFilterActive && (
            <button
              onClick={handleResetFilters}
              data-testid="reset-filters-btn"
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-emerald-50 transition-colors"
            >
              <X className="w-3.5 h-3.5" /> Clear Filters
            </button>
          )}
        </div>

        {/* Search, Dropdown Filters, and Sorting Controls (Phase 4) */}
        <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            {/* Search Input (HIST-005) */}
            <div className="relative flex-1 min-w-[200px] max-w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                data-testid="history-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by company, role (e.g. SDE), track, or topic..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            {/* Company Dropdown (HIST-003) */}
            <div className="w-full sm:w-auto min-w-[130px]">
              <select
                data-testid="company-filter-select"
                value={companyFilter}
                onChange={(e) => setCompanyFilter(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="all">All Companies</option>
                {availableCompanies.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Interview Track / Category Dropdown (HIST-004) */}
            <div className="w-full sm:w-auto min-w-[120px]">
              <select
                data-testid="track-filter-select"
                value={trackFilter}
                onChange={(e) => setTrackFilter(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="all">All Tracks</option>
                <option value="technical">Technical</option>
                <option value="hr">HR</option>
                <option value="behavioral">Behavioral</option>
                <option value="coding">Coding</option>
                <option value="system-design">System Design</option>
                <option value="mixed">Mixed</option>
              </select>
            </div>

            {/* Interaction Mode Dropdown */}
            <div className="w-full sm:w-auto min-w-[110px]">
              <select
                data-testid="mode-filter-select"
                value={modeFilter}
                onChange={(e) => setModeFilter(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="all">All Modes</option>
                <option value="video">Video</option>
                <option value="text">Practice (Text)</option>
                <option value="voice">Voice</option>
              </select>
            </div>

            {/* Score Range Filter */}
            <div className="w-full sm:w-auto min-w-[110px]">
              <select
                data-testid="score-filter-select"
                value={scoreRangeFilter}
                onChange={(e) => setScoreRangeFilter(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="all">All Scores</option>
                <option value="high">Score ≥ 75%</option>
                <option value="mid">Score 50-74%</option>
                <option value="low">Score &lt; 50%</option>
              </select>
            </div>

            {/* Sorting Dropdown */}
            <div className="w-full sm:w-auto min-w-[120px]">
              <select
                data-testid="sort-filter-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="highest_score">Highest Score</option>
                <option value="lowest_score">Lowest Score</option>
                <option value="longest">Longest Duration</option>
                <option value="shortest">Shortest Duration</option>
              </select>
            </div>
          </div>
        </div>

        {/* Sessions Content List (HIST-001) */}
        <div className="space-y-3">
          {/* Empty state when active user has 0 sessions (HIST-008) */}
          {sessions.length === 0 ? (
            <div className="p-12 bg-white rounded-2xl border border-slate-200 text-center space-y-3" data-testid="empty-history-state">
              <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto border border-emerald-200/80">
                <History className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-800">No Interview Sessions Recorded Yet</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                You haven&apos;t completed any mock interviews yet. Start your first practice session to build your interview history, track AI scores, and earn readiness badges.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  href="/practice"
                  data-testid="start-first-interview-btn"
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs shadow-emerald-600/30 transition-all"
                >
                  Start First Interview
                </Link>
                <Link
                  href="/video-interview"
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors"
                >
                  Start Video Mock
                </Link>
              </div>
            </div>
          ) : filteredAndSortedSessions.length === 0 ? (
            /* Empty state when search or filters match 0 records */
            <div className="p-12 bg-white rounded-2xl border border-slate-200 text-center space-y-3" data-testid="no-filtered-results">
              <Filter className="w-8 h-8 text-slate-300 mx-auto" />
              <h3 className="text-sm font-bold text-slate-700">No Interview Sessions Match Your Filters</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Try widening your search terms, changing the interview track, or resetting your filter criteria.
              </p>
              <button
                onClick={handleResetFilters}
                className="px-4 py-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold hover:bg-emerald-100 transition-colors"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            /* Rendered Session Cards (HIST-001, HIST-009) */
            filteredAndSortedSessions.map((s) => {
              const scoreBadge = getScoreBadgeProps(s.overallScore);
              const durationMins = Math.round(s.durationSeconds / 60);
              const formattedDate = new Date(s.createdAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              });

              return (
                <div
                  key={s.id}
                  data-testid={`session-row-${s.id}`}
                  className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:border-slate-300 hover:shadow-xs transition-all"
                >
                  {/* Left: Avatar & Metadata */}
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-800 font-bold flex items-center justify-center shrink-0 text-base border border-slate-200">
                      {s.company ? s.company.charAt(0) : "M"}
                    </div>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Status Badge */}
                        <span
                          className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md border ${s.status === "completed"
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200/60"
                            : s.status === "in-progress"
                              ? "bg-amber-50 text-amber-800 border-amber-200/60"
                              : "bg-slate-100 text-slate-600 border-slate-200"
                            }`}
                        >
                          {s.status}
                        </span>

                        {/* Mode Badge */}
                        <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                          {s.interactionMode.toUpperCase()}
                        </span>

                        <span className="text-xs text-slate-400">•</span>
                        <span className="text-xs text-slate-600 font-semibold">{s.company}</span>
                        <span className="text-xs text-slate-400">•</span>
                        <span className="text-xs text-slate-500 capitalize">{s.interviewType}</span>
                      </div>

                      <h3 className="text-sm md:text-base font-bold text-slate-900">
                        {s.title}
                      </h3>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span>
                          Role: <strong className="text-slate-700">{s.jobRole}</strong>
                        </span>
                        <span>•</span>
                        <span>
                          Difficulty: <strong className="capitalize text-slate-700">{s.difficulty}</strong>
                        </span>
                        <span>•</span>
                        <span>{s.questions?.length || 0} questions</span>
                        <span>•</span>
                        <span>{durationMins > 0 ? `${durationMins} mins` : "< 1 min"}</span>
                        <span>•</span>
                        <span>{formattedDate}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Score Badge & Actions */}
                  <div className="flex flex-wrap items-center justify-between xl:justify-end gap-3 pt-3 xl:pt-0 border-t xl:border-t-0 border-slate-100">
                    {/* Semantic Score Badge (HIST-009) */}
                    <div className="text-left xl:text-right pr-2">
                      <span
                        data-testid="score-badge"
                        className={`inline-block text-base md:text-lg font-extrabold px-2.5 py-0.5 rounded-lg border ${scoreBadge.badge}`}
                      >
                        {scoreBadge.label}
                      </span>
                      <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider mt-0.5">
                        Overall Score
                      </p>
                    </div>

                    {/* View Details Drawer Button */}
                    <button
                      onClick={() => setSelectedSessionForDetails(s)}
                      data-testid="view-details-btn"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-500" /> View Details
                    </button>

                    {/* View Diagnostic Report Button (HIST-006) */}
                    <Link
                      href={`/evaluation/${s.id}`}
                      data-testid="view-report-btn"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs shadow-emerald-600/30 transition-all"
                    >
                      View Report <ArrowRight className="w-3.5 h-3.5" />
                    </Link>

                    {/* Delete Session Button (HIST-007) */}
                    <button
                      onClick={() => setSessionToDelete(s)}
                      data-testid="delete-session-btn"
                      className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                      title="Delete interview session"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* =========================================================================
          SESSION DETAILS SLIDE-OVER DRAWER (Phase 5)
      ========================================================================= */}
      {selectedSessionForDetails && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/40 backdrop-blur-xs flex justify-end animate-in fade-in duration-200">
          <div data-testid="session-details-drawer" className="w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-300">
            {/* Drawer Header */}
            <div className="p-6 bg-slate-50 border-b border-slate-200 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                    {selectedSessionForDetails.status.toUpperCase()}
                  </span>
                  <span className="text-xs text-slate-400">•</span>
                  <span className="text-xs text-slate-600 font-semibold">{selectedSessionForDetails.company}</span>
                  <span className="text-xs text-slate-400">•</span>
                  <span className="text-xs text-slate-500 capitalize">{selectedSessionForDetails.interactionMode}</span>
                </div>
                <h2 className="text-lg font-bold text-slate-900 mt-1">
                  {selectedSessionForDetails.title}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Role: <strong className="text-slate-700">{selectedSessionForDetails.jobRole}</strong> • Difficulty: <strong className="capitalize text-slate-700">{selectedSessionForDetails.difficulty}</strong>
                </p>
              </div>

              <button
                onClick={() => setSelectedSessionForDetails(null)}
                data-testid="close-details-btn"
                className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Score & Metrics Overview */}
              <div className="p-4 bg-gradient-to-r from-emerald-50/60 to-white rounded-xl border border-emerald-200/80 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-emerald-900 uppercase tracking-wider">
                    Performance Score
                  </span>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <span className="text-3xl font-extrabold text-emerald-700">
                      {selectedSessionForDetails.overallScore !== undefined ? `${selectedSessionForDetails.overallScore}%` : "Pending"}
                    </span>
                    <span className="text-xs text-slate-500">
                      {(() => {
                        const ansList = selectedSessionForDetails.answers || [];
                        const evalCount = ansList.filter(
                          (a) => !a.skipped && a.status !== "SKIPPED" && Boolean(a.answer?.trim())
                        ).length;
                        const skipCount = selectedSessionForDetails.questions?.length
                          ? Math.max(0, selectedSessionForDetails.questions.length - evalCount)
                          : ansList.filter((a) => a.skipped || a.status === "SKIPPED").length;
                        return `across ${evalCount} answered question(s)${skipCount > 0 ? ` • ${skipCount} skipped` : ""}`;
                      })()}
                    </span>
                  </div>
                </div>

                <Link
                  href={`/evaluation/${selectedSessionForDetails.id}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-all"
                >
                  Full Scorecard <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>

              {/* Summary Feedback */}
              {selectedSessionForDetails.summaryFeedback && (
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5">
                  <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-emerald-600" /> Executive AI Summary
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {selectedSessionForDetails.summaryFeedback}
                  </p>
                </div>
              )}

              {/* Questions & Answers Detail List */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Session Questions & Submitted Answers ({selectedSessionForDetails.questions?.length || 0})
                </h4>

                {selectedSessionForDetails.questions?.map((q, idx) => {
                  const ans = selectedSessionForDetails.answers?.find((a) => a.questionId === q.id);
                  const isSkipped = !ans || Boolean(ans.skipped || ans.status === "SKIPPED" || !ans.answer?.trim());
                  const evalData = !isSkipped ? ans?.aiEvaluation : undefined;

                  return (
                    <div key={q.id || idx} className="p-4 bg-white border border-slate-200 rounded-xl space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          Q{idx + 1}
                        </span>
                        <span
                          data-testid={`history-question-badge-${idx}`}
                          className={`text-[10px] font-bold px-2 py-0.5 rounded border ${isSkipped
                            ? "bg-amber-50 text-amber-800 border-amber-200"
                            : typeof ans?.score === "number" && ans.score >= 75
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : "bg-slate-100 text-slate-700 border-slate-200"
                            }`}
                        >
                          {isSkipped ? "Status: Skipped" : `${ans?.score ?? 0}%`}
                        </span>
                      </div>

                      <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                        {q.text}
                      </p>

                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 text-xs text-slate-700 font-mono whitespace-pre-wrap">
                        {isSkipped ? (
                          <span className="text-amber-800 italic">Question skipped by candidate — not evaluated or scored.</span>
                        ) : ans?.answer ? (
                          ans.answer
                        ) : (
                          <span className="text-slate-400 italic">No response provided.</span>
                        )}
                      </div>

                      {/* Missing concepts tags */}
                      {!isSkipped && evalData && (evalData.missingConcepts || evalData.keyPointsMissed)?.length ? (
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-amber-900 uppercase tracking-wider block">
                            Key Missing Concepts:
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {(evalData.missingConcepts || evalData.keyPointsMissed).map((concept, cIdx) => (
                              <span
                                key={cIdx}
                                className="text-[10px] bg-amber-50 text-amber-900 px-2 py-0.5 rounded border border-amber-200"
                              >
                                ⚠ {concept}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Drawer Footer Actions */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
              <Link
                href={`/practice?company=${encodeURIComponent(selectedSessionForDetails.company)}&role=${encodeURIComponent(selectedSessionForDetails.jobRole)}&category=${selectedSessionForDetails.interviewType}`}
                data-testid="practice-again-from-details"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 text-xs font-bold text-emerald-800 shadow-2xs transition-all"
              >
                <RotateCcw className="w-3.5 h-3.5 text-emerald-600" /> Practice This Role Again
              </Link>

              <button
                onClick={() => setSelectedSessionForDetails(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold transition-colors"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          DELETE CONFIRMATION MODAL (HIST-007)
      ========================================================================= */}
      {sessionToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div
            data-testid="delete-modal"
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4 animate-in zoom-in-95 duration-200"
          >
            <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center border border-rose-200">
              <Trash2 className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900">
                Delete Interview Record?
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Are you sure you want to permanently delete this interview session for{" "}
                <strong className="text-slate-800">
                  {sessionToDelete.company} — {sessionToDelete.jobRole}
                </strong>
                ? This will remove this record from your history and recalculate your dashboard analytics. This action cannot be undone.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => setSessionToDelete(null)}
                data-testid="cancel-delete-btn"
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                data-testid="confirm-delete-btn"
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs shadow-rose-600/30 transition-all"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function HistoryPage() {
  return (
    <Suspense
      fallback={
        <AppShell>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center text-sm text-slate-500">
            Loading interview history...
          </div>
        </AppShell>
      }
    >
      <HistoryPageContent />
    </Suspense>
  );
}
