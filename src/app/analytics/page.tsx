"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  BarChart3,
  TrendingUp,
  Award,
  CheckCircle2,
  Clock,
  Target,
  Sparkles,
  AlertTriangle,
  Lightbulb,
  Building2,
  Briefcase,
  PlayCircle,
  Video,
  Download,
  Printer,
  Filter,
  X,
  FileSpreadsheet,
  Calendar,
  Layers,
  Flame,
  ArrowRight,
  ExternalLink,
  HelpCircle,
  Brain,
  Zap,
  TrendingDown,
  Activity,
  Check,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from "recharts";
import { AppShell } from "@/components/layout/AppShell";
import { analyticsService } from "@/lib/services/analyticsService";
import { interviewService } from "@/lib/services/interviewService";
import { useAI } from "@/context/AIContext";
import { AnalyticsSummary, AnalyticsFilterOptions, AnalyticsInsightItem, InterviewSession } from "@/types";

export default function AnalyticsPage() {
  const [dateRange, setDateRange] = useState<"7d" | "30d" | "90d" | "all">("all");
  const [selectedCompany, setSelectedCompany] = useState<string>("all");
  const [selectedRole, setSelectedRole] = useState<string>("all");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedMode, setSelectedMode] = useState<string>("all");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("all");
  const [selectedSkill, setSelectedSkill] = useState<string>("all");
  const [selectedSkillTab, setSelectedSkillTab] = useState<"all" | "Strong" | "Improving" | "Needs Improvement" | "Insufficient Data">("all");

  const [allSessions, setAllSessions] = useState<InterviewSession[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [insights, setInsights] = useState<AnalyticsInsightItem[]>([]);
  const [insightsSource, setInsightsSource] = useState<"gemini" | "deterministic">("deterministic");
  const [geminiFallbackNotice, setGeminiFallbackNotice] = useState<string | null>(null);
  const [isGeneratingGemini, setIsGeneratingGemini] = useState<boolean>(false);
  const { isGeminiAvailable: geminiAvailable } = useAI();

  const availableCompanies = useMemo(() => {
    const set = new Set<string>();
    allSessions.forEach((s) => {
      if (s.company) set.add(s.company);
    });
    return Array.from(set).sort();
  }, [allSessions]);

  const availableRoles = useMemo(() => {
    const set = new Set<string>();
    allSessions.forEach((s) => {
      if (s.jobRole) set.add(s.jobRole);
    });
    return Array.from(set).sort();
  }, [allSessions]);

  const availableSkills = useMemo(() => {
    const set = new Set<string>();
    allSessions.forEach((s) => {
      s.questions?.forEach((q) => {
        (q.tags || []).forEach((t) => set.add(t));
        if (q.topic) set.add(q.topic);
      });
    });
    return Array.from(set).sort();
  }, [allSessions]);

  // Recalculate analytics whenever filter criteria change (ANLY-009)
  useEffect(() => {
    setAllSessions(interviewService.getSessions());
    const filters: AnalyticsFilterOptions = {
      dateRange,
      company: selectedCompany,
      jobRole: selectedRole,
      interviewType: selectedType,
      interactionMode: selectedMode,
      difficulty: selectedDifficulty,
      skill: selectedSkill,
    };
    const summary = analyticsService.getAnalyticsSummary(filters);
    setAnalytics(summary);
    setInsights(summary.detailedInsights || []);
    setInsightsSource("deterministic");
    setGeminiFallbackNotice(null);
  }, [
    dateRange,
    selectedCompany,
    selectedRole,
    selectedType,
    selectedMode,
    selectedDifficulty,
    selectedSkill,
  ]);

  const isFilterActive =
    dateRange !== "all" ||
    selectedCompany !== "all" ||
    selectedRole !== "all" ||
    selectedType !== "all" ||
    selectedMode !== "all" ||
    selectedDifficulty !== "all" ||
    selectedSkill !== "all";

  const handleResetFilters = () => {
    setDateRange("all");
    setSelectedCompany("all");
    setSelectedRole("all");
    setSelectedType("all");
    setSelectedMode("all");
    setSelectedDifficulty("all");
    setSelectedSkill("all");
  };

  // Trigger Gemini Analysis if API Key available
  const handleGenerateGeminiInsights = async () => {
    if (!analytics) return;
    setIsGeneratingGemini(true);
    setGeminiFallbackNotice(null);
    try {
      const res = await analyticsService.generateAIInsightsWithGemini(analytics);
      setInsights(res.insights);
      setInsightsSource(res.source);
      if (res.source === "deterministic" && res.error) {
        setGeminiFallbackNotice(res.error);
      }
    } catch {
      setInsightsSource("deterministic");
      setGeminiFallbackNotice("Gemini API unavailable; using deterministic local insights.");
    } finally {
      setIsGeneratingGemini(false);
    }
  };

  // Export Analytics as JSON (ANLY-015)
  const handleExportJSON = () => {
    if (!analytics) return;
    const exportData = {
      exportedAt: new Date().toISOString(),
      activeFilters: {
        dateRange,
        company: selectedCompany,
        role: selectedRole,
        type: selectedType,
        mode: selectedMode,
        difficulty: selectedDifficulty,
        skill: selectedSkill,
      },
      summary: analytics,
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mockmate-analytics-${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Export Analytics as CSV (Phase 9)
  const handleExportCSV = () => {
    if (!analytics) return;
    const rows = [
      ["Metric", "Value"],
      ["Cumulative Average Score", `${analytics.overallAverageScore}%`],
      ["Total Interviews Attempted", analytics.totalInterviews.toString()],
      ["Completed Interviews", analytics.completedInterviews.toString()],
      ["Highest Interview Score", `${analytics.highestScore ?? analytics.bestScore ?? 0}%`],
      ["Interview Completion Rate", `${analytics.completionRate || 0}%`],
      ["Total Questions Answered", (analytics.questionsAnswered ?? analytics.totalQuestionsPracticed).toString()],
      ["Skipped Questions Count", (analytics.skippedQuestionsCount ?? 0).toString()],
      ["Total Practice Time (Minutes)", analytics.totalPracticeTimeMinutes.toString()],
      ["Active Preparation Plans", (analytics.activePlansCount ?? analytics.preparationPlanMetrics?.activePlans ?? 0).toString()],
      ["Average Response Pace (Seconds)", `${analytics.averageQuestionTimeSeconds || 0}s`],
      ["Technical Track Average", `${analytics.technicalAverage}%`],
      ["HR Track Average", `${analytics.hrAverage}%`],
      ["Behavioral Track Average", `${analytics.behavioralAverage}%`],
      ["Readiness Percentile", analytics.readinessPercentile || "N/A"],
      [],
      ["Company Breakdown", "Role", "Attempts", "Completed", "Average Score", "Highest Score", "Latest Session"],
      ...(analytics.companyBreakdown || []).map((c) => [
        c.company,
        c.role,
        c.attempts.toString(),
        c.completed.toString(),
        `${c.averageScore}%`,
        `${c.highestScore ?? c.averageScore}%`,
        c.latestDate,
      ]),
      [],
      ["Skill Proficiency", "Average Score", "Question Count", "Status", "Trend"],
      ...(analytics.skillProficiencies || []).map((s) => [
        s.skill,
        `${s.score}%`,
        s.count.toString(),
        s.status,
        s.trend || "stable",
      ]),
      [],
      ["Preparation Plan Metrics", "Value"],
      ["Total Plans", (analytics.preparationPlanMetrics?.totalPlans ?? 0).toString()],
      ["Active Plans", (analytics.preparationPlanMetrics?.activePlans ?? 0).toString()],
      ["Completed Plans", (analytics.preparationPlanMetrics?.completedPlans ?? 0).toString()],
      ["Activity Completion Rate", `${analytics.preparationPlanMetrics?.activityCompletionRate ?? 0}%`],
      ["Completed Activities", (analytics.preparationPlanMetrics?.completedActivities ?? 0).toString()],
      ["Skipped Activities", (analytics.preparationPlanMetrics?.skippedActivities ?? 0).toString()],
      ["Pending Activities", (analytics.preparationPlanMetrics?.pendingActivities ?? 0).toString()],
      ["Daily Consistency Streak (Days)", (analytics.preparationPlanMetrics?.dailyConsistencyStreak ?? analytics.practiceStreakDays).toString()],
    ];

    const csvContent = "data:text/csv;charset=utf-8," + rows.map((e) => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const a = document.createElement("a");
    a.href = encodedUri;
    a.download = `mockmate-analytics-${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Print-friendly report (Phase 9)
  const handlePrint = () => {
    window.print();
  };

  if (!analytics) return null;

  // Filter skills by selected tab
  const filteredSkills = (analytics.skillProficiencies || []).filter((s) => {
    if (selectedSkillTab === "all") return true;
    return s.status === selectedSkillTab;
  });

  return (
    <AppShell>
      <div className="space-y-6 max-w-full overflow-x-hidden pb-12">
        {/* =========================================================================
            HEADER & EXPORT CONTROLS
        ========================================================================= */}
        <div className="p-6 bg-white rounded-2xl border border-stone-200/90 shadow-2xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
                <BarChart3 className="w-3.5 h-3.5 text-emerald-600" />
                Performance Intelligence & Diagnostics
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-slate-900 mt-1">
                Candidate Analytics Dashboard
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Dynamic evaluation metrics, skill mastery trajectories, interview pacing, and roadmap milestone tracking.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {geminiAvailable && (
                <button
                  onClick={handleGenerateGeminiInsights}
                  disabled={isGeneratingGemini}
                  data-testid="gemini-insights-btn"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-semibold transition-colors disabled:opacity-50"
                  title="Synthesize AI Insights using verified Gemini key"
                >
                  {isGeneratingGemini ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Brain className="w-3.5 h-3.5 text-purple-600" />
                  )}
                  {isGeneratingGemini ? "Analyzing..." : "Analyze with Gemini"}
                </button>
              )}

              <button
                onClick={handleExportJSON}
                data-testid="export-json-btn"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors"
                title="Download Analytics JSON"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" /> Export JSON
              </button>

              <button
                onClick={handleExportCSV}
                data-testid="export-csv-btn"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors"
                title="Download CSV Spreadsheet"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" /> Export CSV
              </button>

              <button
                onClick={handlePrint}
                data-testid="print-report-btn"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-xs transition-colors"
                title="Print or Save as PDF"
              >
                <Printer className="w-3.5 h-3.5" /> Print Report
              </button>
            </div>
          </div>
        </div>

        {/* =========================================================================
            INTERACTIVE FILTERS PIPELINE (Phase 6, ANLY-009)
        ========================================================================= */}
        <div className="p-4 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5 uppercase tracking-wider">
              <Filter className="w-3.5 h-3.5 text-emerald-600" /> Multi-Dimensional Filters
            </span>

            {isFilterActive && (
              <button
                onClick={handleResetFilters}
                data-testid="clear-filters-btn"
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-emerald-50 transition-colors"
              >
                <X className="w-3.5 h-3.5" /> Clear All Filters
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
            {/* 1. Date Range */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 block mb-1 uppercase tracking-wider">
                Date Window
              </label>
              <select
                data-testid="filter-date-range"
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value as any)}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="all">All Time</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="90d">Last 90 Days</option>
              </select>
            </div>

            {/* 2. Target Company */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 block mb-1 uppercase tracking-wider">
                Target Company
              </label>
              <select
                data-testid="filter-company"
                value={selectedCompany}
                onChange={(e) => setSelectedCompany(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="all">All Companies</option>
                {availableCompanies.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* 3. Job Role */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 block mb-1 uppercase tracking-wider">
                Job Role
              </label>
              <select
                data-testid="filter-role"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="all">All Roles</option>
                {availableRoles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            {/* 4. Interview Type */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 block mb-1 uppercase tracking-wider">
                Interview Type
              </label>
              <select
                data-testid="filter-type"
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="all">All Types</option>
                <option value="technical">Technical</option>
                <option value="behavioral">Behavioral</option>
                <option value="hr">HR</option>
                <option value="coding">Coding</option>
                <option value="system-design">System Design</option>
                <option value="mock">Full Mock</option>
              </select>
            </div>

            {/* 5. Interaction Mode */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 block mb-1 uppercase tracking-wider">
                Practice Mode
              </label>
              <select
                data-testid="filter-mode"
                value={selectedMode}
                onChange={(e) => setSelectedMode(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="all">All Modes</option>
                <option value="video">AI Video Mock</option>
                <option value="text">Interactive Practice</option>
                <option value="voice">Voice Conversation</option>
              </select>
            </div>

            {/* 6. Difficulty */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 block mb-1 uppercase tracking-wider">
                Difficulty
              </label>
              <select
                data-testid="filter-difficulty"
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="all">All Levels</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>

            {/* 7. Skill Filter (Phase 6) */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 block mb-1 uppercase tracking-wider">
                Specific Skill
              </label>
              <select
                data-testid="filter-skill"
                value={selectedSkill}
                onChange={(e) => setSelectedSkill(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="all">All Skills</option>
                {availableSkills.map((sk) => (
                  <option key={sk} value={sk}>
                    {sk}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* =========================================================================
            ZERO DATA / EMPTY STATE NOTICE (ANLY-008, ANLY-010)
        ========================================================================= */}
        {analytics.completedInterviews === 0 && (
          <div
            data-testid="empty-analytics-banner"
            className="p-6 bg-gradient-to-r from-emerald-50/70 to-white rounded-2xl border border-emerald-200 flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-emerald-950 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                {allSessions.length === 0 ? "Welcome to MockMate Analytics" : "No Completed Interviews Match Filter"}
              </h3>
              <p className="text-xs text-slate-600 max-w-xl">
                {allSessions.length === 0
                  ? "Your performance diagnostic will calibrate automatically once you complete your first practice question or AI video mock interview. Start a session now to unlock personalized insights."
                  : "No completed interviews matched the selected filter criteria. Try adjusting or clearing your active filters to view all historical metrics."}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/practice"
                data-testid="start-practice-cta"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs shadow-emerald-600/30 transition-all"
              >
                <PlayCircle className="w-3.5 h-3.5" /> Start Practice
              </Link>
              <Link
                href="/video-interview"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors"
              >
                <Video className="w-3.5 h-3.5 text-slate-500" /> Video Mock
              </Link>
            </div>
          </div>
        )}

        {/* =========================================================================
            8 KPI CARDS OVERVIEW (Phase 2, All 8 Required Cards + Tooltips)
        ========================================================================= */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-3.5">
          {/* Card 1: Total Interview Attempts */}
          <div className="p-4 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-1 relative group">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                1. Total Attempts
              </span>
              <div className="cursor-help" title="Total number of initiated interview rounds, including text practice and AI video sessions.">
                <HelpCircle className="w-3 h-3 text-slate-300 group-hover:text-slate-500 transition-colors" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-slate-900" data-testid="kpi-total-interviews">
              {analytics.totalInterviews}
            </p>
            <span className="text-[10px] font-medium text-slate-500 block truncate" data-testid="kpi-total-attempts-note">
              Practice & Mock Sessions
            </span>
          </div>

          {/* Card 2: Completed Interviews */}
          <div className="p-4 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-1 relative group">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                2. Completed Interviews
              </span>
              <div className="cursor-help" title="Sessions completed where all questions received evaluation. Excludes incomplete or abandoned rounds.">
                <HelpCircle className="w-3 h-3 text-slate-300 group-hover:text-slate-500 transition-colors" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-emerald-700" data-testid="kpi-completed-interviews">
              {analytics.completedInterviews}
            </p>
            <span className="text-[10px] font-medium text-emerald-800 block truncate">
              {analytics.completionRate}% completion rate
            </span>
          </div>

          {/* Card 3: Average Interview Score (Preserves genuine 0%) */}
          <div className="p-4 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-1 relative group">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                3. Average Score
              </span>
              <div className="cursor-help" title="Weighted arithmetic average across evaluated completed sessions. Genuine 0% scores are preserved.">
                <HelpCircle className="w-3 h-3 text-slate-300 group-hover:text-slate-500 transition-colors" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-slate-900" data-testid="kpi-average-score">
              {analytics.overallAverageScore}%
            </p>
            <span
              className="text-[10px] font-semibold text-emerald-700 block truncate"
              data-testid="kpi-readiness-percentile"
            >
              {analytics.readinessPercentile}
            </span>
          </div>

          {/* Card 4: Highest Interview Score */}
          <div className="p-4 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-1 relative group">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                4. Highest Score
              </span>
              <div className="cursor-help" title="Peak evaluation score achieved in any completed interview session.">
                <HelpCircle className="w-3 h-3 text-slate-300 group-hover:text-slate-500 transition-colors" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-slate-900" data-testid="kpi-highest-score">
              {analytics.highestScore ?? analytics.bestScore ?? 0}%
            </p>
            <span className="text-[10px] font-medium text-slate-500 block truncate" data-testid="kpi-best-score">
              Peak Session Score
            </span>
          </div>

          {/* Card 5: Total Preparation Time */}
          <div className="p-4 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-1 relative group">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                5. Total Prep Time
              </span>
              <div className="cursor-help" title="Cumulative preparation time aggregated from actual recorded session durations.">
                <HelpCircle className="w-3 h-3 text-slate-300 group-hover:text-slate-500 transition-colors" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-slate-900" data-testid="kpi-total-time">
              {Math.floor(analytics.totalPracticeTimeMinutes / 60) > 0
                ? `${Math.floor(analytics.totalPracticeTimeMinutes / 60)}h ${analytics.totalPracticeTimeMinutes % 60}m`
                : `${analytics.totalPracticeTimeMinutes}m`}
            </p>
            <span className="text-[10px] font-medium text-slate-500 block truncate">
              {analytics.totalPracticeTimeMinutes > 0 ? `${analytics.totalPracticeTimeMinutes} mins recorded` : "0 mins"}
            </span>
          </div>

          {/* Card 6: Interview Completion Rate */}
          <div className="p-4 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-1 relative group">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                6. Completion Rate
              </span>
              <div className="cursor-help" title="Percentage of started interview attempts completed without abandonment.">
                <HelpCircle className="w-3 h-3 text-slate-300 group-hover:text-slate-500 transition-colors" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-slate-900" data-testid="kpi-completion-rate">
              {analytics.completionRate}%
            </p>
            <span className="text-[10px] font-medium text-slate-500 block truncate">
              {analytics.completedInterviews} of {analytics.totalInterviews} finished
            </span>
          </div>

          {/* Card 7: Active Preparation Plans */}
          <div className="p-4 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-1 relative group">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                7. Active Plans
              </span>
              <div className="cursor-help" title="Structured multi-day study roadmaps currently active and in progress.">
                <HelpCircle className="w-3 h-3 text-slate-300 group-hover:text-slate-500 transition-colors" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-emerald-700" data-testid="kpi-active-plans">
              {analytics.activePlansCount ?? analytics.preparationPlanMetrics?.activePlans ?? 0}
            </p>
            <span className="text-[10px] font-medium text-slate-500 block truncate">
              {analytics.preparationPlanMetrics?.totalPlans ?? 0} total roadmaps
            </span>
          </div>

          {/* Card 8: Questions Answered */}
          <div className="p-4 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-1 relative group">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                8. Questions Answered
              </span>
              <div className="cursor-help" title="Total evaluated questions answered across sessions. Skipped questions are counted separately.">
                <HelpCircle className="w-3 h-3 text-slate-300 group-hover:text-slate-500 transition-colors" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-slate-900" data-testid="kpi-total-questions">
              {analytics.questionsAnswered ?? analytics.totalQuestionsPracticed}
            </p>
            <span className="text-[10px] font-medium text-emerald-700 block truncate" data-testid="kpi-practice-streak">
              {analytics.practiceStreakDays} Day Streak • {analytics.skippedQuestionsCount ?? 0} skipped ({analytics.sessionProgressRate ?? 0}% session progress)
            </span>
          </div>
        </div>

        {/* =========================================================================
            PHASE 4: INTELLIGENT PERFORMANCE INSIGHTS (AI PERFORMANCE INSIGHTS)
        ========================================================================= */}
        <div
          data-testid="ai-performance-insights"
          className="p-6 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Brain className="w-4 h-4 text-emerald-600" /> AI Performance Insights
                </h3>
                <span
                  data-testid="ai-insights-attribution"
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${insightsSource === "gemini"
                    ? "bg-purple-50 text-purple-700 border-purple-200"
                    : "bg-emerald-50 text-emerald-800 border-emerald-200"
                    }`}
                >
                  {insightsSource === "gemini" ? "Generated by Gemini AI" : "Rule-Based Performance Analysis"}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Targeted diagnostic takeaways backed by your actual score data, speed, and evaluation history.
              </p>
              {geminiFallbackNotice && (
                <p className="text-[11px] text-amber-700 mt-1" data-testid="ai-insights-fallback-notice">
                  {geminiFallbackNotice}
                </p>
              )}
            </div>

            <span className="text-xs text-slate-500 font-medium">
              {insights.length} Actionable Observations
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {insights.map((ins) => (
              <div
                key={ins.id}
                className="p-4 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-2.5 flex flex-col justify-between hover:border-slate-300 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {ins.category || "Performance"}
                    </span>
                    <span
                      className={`w-2 h-2 rounded-full ${ins.type === "positive"
                        ? "bg-emerald-500"
                        : ins.type === "warning"
                          ? "bg-amber-500"
                          : "bg-sky-500"
                        }`}
                    />
                  </div>
                  <h4 className="text-xs font-bold text-slate-900">{ins.title}</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">{ins.text}</p>
                </div>

                <div className="pt-2 border-t border-slate-200/60 space-y-1.5">
                  {ins.metricComparison && (
                    <div className="text-[11px] font-semibold text-slate-700 bg-white px-2 py-1 rounded-md border border-slate-200/80">
                      📊 {ins.metricComparison}
                    </div>
                  )}
                  <p className="text-[11px] text-emerald-800 font-medium flex items-start gap-1">
                    <span className="font-bold shrink-0">Action:</span>
                    <span>{ins.actionableStep}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* =========================================================================
            PHASE 3.A: PERFORMANCE TREND CHART & SCORE TIERS
        ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Performance Trajectory Line/Area Chart */}
          <div
            data-testid="weekly-trend-chart"
            className="p-6 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-emerald-600" /> Interview Performance Trend
                </h3>
                <p className="text-[11px] text-slate-400">
                  Chronological scoring progression with average benchmarks (ANLY-003)
                </p>
              </div>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60">
                Current Avg: {analytics.overallAverageScore}%
              </span>
            </div>

            <div className="h-60 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.weeklyTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="emeraldGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="day" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 100]} stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0F172A",
                      borderRadius: "0.75rem",
                      color: "#FFF",
                      fontSize: "12px",
                      border: "none",
                    }}
                    formatter={(val: any) => [`${val}% Score`, "Interview Score"]}
                    labelFormatter={(label, payload) => {
                      const item = payload?.[0]?.payload;
                      return item?.date ? `${label} (${item.date})` : label;
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#059669"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#emeraldGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Score Tier Distribution */}
          <div
            data-testid="score-tier-distribution"
            className="p-6 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-emerald-600" /> Score Distribution Tiers
                </h3>
                <p className="text-[11px] text-slate-400">
                  Interview performance categorized by standardized score brackets (ANLY-007)
                </p>
              </div>
              <span className="text-xs text-slate-500 font-semibold">
                {analytics.completedInterviews} Scored Sessions
              </span>
            </div>

            <div className="space-y-4 pt-2">
              {/* Excellent Tier (>= 75%) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-emerald-800 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Strong / Excellent (≥ 75%)
                  </span>
                  <span className="font-extrabold text-slate-800">
                    {analytics.scoreTierDistribution?.excellent.count || 0} sessions (
                    {analytics.scoreTierDistribution?.excellent.percentage || 0}%)
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                    style={{ width: `${analytics.scoreTierDistribution?.excellent.percentage || 0}%` }}
                  />
                </div>
              </div>

              {/* Good Tier (60% - 74%) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-amber-800 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Competent / Improving (60% – 74%)
                  </span>
                  <span className="font-extrabold text-slate-800">
                    {analytics.scoreTierDistribution?.good.count || 0} sessions (
                    {analytics.scoreTierDistribution?.good.percentage || 0}%)
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-amber-500 transition-all duration-500"
                    style={{ width: `${analytics.scoreTierDistribution?.good.percentage || 0}%` }}
                  />
                </div>
              </div>

              {/* Needs Improvement Tier (< 60%) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-rose-800 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Needs Improvement (&lt; 60%)
                  </span>
                  <span className="font-extrabold text-slate-800">
                    {analytics.scoreTierDistribution?.needsImprovement.count || 0} sessions (
                    {analytics.scoreTierDistribution?.needsImprovement.percentage || 0}%)
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-rose-500 transition-all duration-500"
                    style={{ width: `${analytics.scoreTierDistribution?.needsImprovement.percentage || 0}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* =========================================================================
            PHASE 3.B: SKILL-WISE PERFORMANCE MATRIX (Categorized + Real Metadata)
        ========================================================================= */}
        <div
          data-testid="skill-proficiency-matrix"
          className="p-6 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Target className="w-4 h-4 text-emerald-600" /> Skill-wise Performance Diagnostics
              </h3>
              <p className="text-[11px] text-slate-400">
                Derived strictly from evaluated question topics and tags (DSA, System Design, SQL, OOP, etc.)
              </p>
            </div>

            {/* Filter Tabs for Skills */}
            <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl">
              {(["all", "Strong", "Improving", "Needs Improvement", "Insufficient Data"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setSelectedSkillTab(tab)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${selectedSkillTab === tab
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-900"
                    }`}
                >
                  {tab === "all" ? "All Skills" : tab}
                </button>
              ))}
            </div>
          </div>

          {filteredSkills.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              No skills match the selected status filter. Complete additional mock questions to expand your skill profile.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredSkills.map((sk, idx) => (
                <div key={idx} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800 truncate" title={sk.skill}>
                      {sk.skill}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${sk.status === "Strong"
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : sk.status === "Improving"
                            ? "bg-amber-50 text-amber-800 border-amber-200"
                            : sk.status === "Needs Improvement"
                              ? "bg-rose-50 text-rose-800 border-rose-200"
                              : "bg-slate-100 text-slate-600 border-slate-200"
                          }`}
                      >
                        {sk.status}
                      </span>
                      <span className="font-extrabold text-slate-900">{sk.score}%</span>
                    </div>
                  </div>

                  <div className="w-full h-2 rounded-full bg-slate-200/80 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${sk.status === "Strong"
                        ? "bg-emerald-600"
                        : sk.status === "Improving"
                          ? "bg-amber-500"
                          : sk.status === "Needs Improvement"
                            ? "bg-rose-500"
                            : "bg-slate-400"
                        }`}
                      style={{ width: `${sk.score}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                    <span>{sk.count} evaluated questions</span>
                    {sk.trend && sk.trend !== "new" && (
                      <span
                        className={`font-semibold capitalize flex items-center gap-0.5 ${sk.trend === "improving"
                          ? "text-emerald-600"
                          : sk.trend === "declining"
                            ? "text-rose-600"
                            : "text-slate-500"
                          }`}
                      >
                        {sk.trend === "improving" ? (
                          <TrendingUp className="w-3 h-3" />
                        ) : sk.trend === "declining" ? (
                          <TrendingDown className="w-3 h-3" />
                        ) : (
                          <Activity className="w-3 h-3" />
                        )}
                        {sk.trend}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* =========================================================================
            PHASE 3.C & 3.D: INTERVIEW TYPE VS INTERVIEW MODE ANALYSIS
        ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Phase 3.C: Interview Type Analysis */}
          <div
            data-testid="interview-type-analysis"
            className="p-6 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-emerald-600" /> Interview Type Analysis
                </h3>
                <p className="text-[11px] text-slate-400">
                  Performance across Technical, HR, Behavioral, and Mixed rounds (Phase 3.C)
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-1">
              {(analytics.interviewTypeBreakdown || []).length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-xs">
                  No interview types recorded yet.
                </div>
              ) : (
                (analytics.interviewTypeBreakdown || []).map((t) => (
                  <div key={t.type} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800">{t.label}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-500">
                          {t.completed}/{t.attempts} completed ({t.completionRate ?? 100}%)
                        </span>
                        <span className="font-extrabold text-slate-900 text-sm">{t.averageScore}%</span>
                      </div>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                        style={{ width: `${t.averageScore}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Phase 3.D: Interview Mode Analysis */}
          <div
            data-testid="interview-mode-analysis"
            className="p-6 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Video className="w-4 h-4 text-emerald-600" /> Interview Mode Analysis
                </h3>
                <p className="text-[11px] text-slate-400">
                  Interactive Practice (Text) vs AI Video Interview comparison (Phase 3.D)
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-1">
              {(analytics.interactionModeBreakdown || []).length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-xs">
                  No interaction modes recorded yet.
                </div>
              ) : (
                (analytics.interactionModeBreakdown || []).map((m) => (
                  <div key={m.mode} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800 flex items-center gap-1.5">
                        {m.mode === "video" ? (
                          <Video className="w-3.5 h-3.5 text-purple-600" />
                        ) : (
                          <PlayCircle className="w-3.5 h-3.5 text-emerald-600" />
                        )}
                        {m.label}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-500">
                          {m.completed}/{m.attempts} sessions ({m.completionRate ?? 100}%)
                        </span>
                        <span className="font-extrabold text-slate-900 text-sm">{m.averageScore}%</span>
                      </div>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                        style={{ width: `${m.averageScore}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* =========================================================================
            PHASE 3.E: COMPANY & JOB ROLE ANALYSIS
        ========================================================================= */}
        <div
          data-testid="company-comparison-card"
          className="p-6 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-4"
        >
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-emerald-600" /> Target Company & Job Role Benchmarks
              </h3>
              <p className="text-[11px] text-slate-400">
                Metrics grouped strictly by companies and roles recorded in session history (Phase 3.E)
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              {(analytics.companyBreakdown || []).length} Companies Practiced
            </span>
          </div>

          {(analytics.companyBreakdown || []).length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              No company-specific mock interviews recorded yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {analytics.companyBreakdown?.map((comp) => (
                <div
                  key={`${comp.company}-${comp.role || "unspecified"}`}
                  data-testid={`company-row-${comp.company.toLowerCase()}`}
                  className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2.5 hover:border-slate-300 transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center font-bold text-slate-800 text-sm shrink-0">
                        {comp.company.charAt(0)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs font-bold text-slate-900 truncate">{comp.company}</h4>
                        {comp.role && (
                          <span className="text-[10px] text-slate-400 block truncate">{comp.role}</span>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-base font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-200/80 block">
                        {comp.averageScore}%
                      </span>
                      <span className="text-[9px] text-slate-400 block mt-0.5">
                        High: {comp.highestScore ?? comp.averageScore}%
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-200/60">
                    <span>{comp.completed} completed ({comp.attempts} attempts)</span>
                    <span className="text-slate-400">
                      {new Date(comp.latestDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* =========================================================================
            PHASE 5: PREPARATION PLAN ANALYTICS (Milestones, Activities & Consistency)
        ========================================================================= */}
        <div
          data-testid="preparation-plan-analytics"
          className="p-6 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-4"
        >
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-emerald-600" /> Preparation Plan Progress & Milestones
              </h3>
              <p className="text-[11px] text-slate-400">
                Scheduled activities, completion rates, and daily consistency from active study roadmaps (Phase 5)
              </p>
            </div>
            <Link
              href="/preparation-plans"
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
            >
              Manage Plans <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3.5 pt-1">
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Total Plans</span>
              <p className="text-xl font-extrabold text-slate-900">
                {analytics.preparationPlanMetrics?.totalPlans || 0}
              </p>
              <span className="text-[10px] text-emerald-700 font-semibold block">
                {analytics.preparationPlanMetrics?.activePlans || 0} active, {analytics.preparationPlanMetrics?.completedPlans || 0} completed
              </span>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Activity Rate</span>
              <p className="text-xl font-extrabold text-emerald-700">
                {analytics.preparationPlanMetrics?.activityCompletionRate || 0}%
              </p>
              <span className="text-[10px] text-slate-500 block">
                {analytics.preparationPlanMetrics?.completedActivities || 0} of {analytics.preparationPlanMetrics?.totalScheduledActivities || 0} done
              </span>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Pending Tasks</span>
              <p className="text-xl font-extrabold text-slate-900">
                {analytics.preparationPlanMetrics?.pendingActivities || 0}
              </p>
              <span className="text-[10px] text-slate-500 block">Scheduled upcoming</span>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Skipped Tasks</span>
              <p className="text-xl font-extrabold text-slate-700">
                {analytics.preparationPlanMetrics?.skippedActivities || 0}
              </p>
              <span className="text-[10px] text-slate-400 block">Kept separate</span>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Daily Streak</span>
              <p className="text-xl font-extrabold text-emerald-700 flex items-center gap-1">
                <Flame className="w-4 h-4 text-amber-500" />
                {analytics.preparationPlanMetrics?.dailyConsistencyStreak || analytics.practiceStreakDays} Days
              </p>
              <span className="text-[10px] text-slate-500 block">Continuous practice</span>
            </div>
          </div>
        </div>

        {/* =========================================================================
            DIAGNOSTIC INSIGHTS: STRENGTHS, WEAKNESSES, RECOMMENDATIONS (Phase 8, ANLY-005)
        ========================================================================= */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Top Strengths (ANLY-005) */}
          <div
            data-testid="analytics-strengths"
            className="p-5 bg-emerald-50/50 rounded-2xl border border-emerald-200/60 space-y-2"
          >
            <h4 className="text-xs font-bold text-emerald-950 flex items-center gap-1.5 uppercase tracking-wider">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Key Strengths (Top 3)
            </h4>
            <ul className="space-y-2 text-xs text-emerald-900/90 leading-relaxed">
              {analytics.strengths.map((s, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="text-emerald-500 font-bold">•</span>
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Areas for Improvement (ANLY-005) */}
          <div
            data-testid="analytics-weaknesses"
            className="p-5 bg-amber-50/50 rounded-2xl border border-amber-200/60 space-y-2"
          >
            <h4 className="text-xs font-bold text-amber-950 flex items-center gap-1.5 uppercase tracking-wider">
              <AlertTriangle className="w-4 h-4 text-amber-600" /> Focus Areas (Top 3)
            </h4>
            <ul className="space-y-2 text-xs text-amber-900/90 leading-relaxed">
              {analytics.weaknesses.map((w, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="text-amber-500 font-bold">•</span>
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Actionable Recommendations */}
          <div
            data-testid="analytics-recommendations"
            className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2"
          >
            <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5 uppercase tracking-wider">
              <Lightbulb className="w-4 h-4 text-emerald-600" /> Actionable Next Steps
            </h4>
            <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
              {analytics.recommendations.map((r, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="text-emerald-500 font-bold">•</span>
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
